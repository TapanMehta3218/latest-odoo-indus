const pool = require("../db");
const { getClient } = require("../db");
const { stockEvents } = require("../realtime/pg-listener");
const { invalidateStockCache, invalidateDashboardCache } = require("../cache/stock-cache");

const ALLOWED_TRANSITIONS = {
  draft: ["waiting", "canceled"],
  waiting: ["ready", "canceled"],
  ready: ["done", "canceled"],
  done: [],
  canceled: [],
};

function notifyStockChanged(_payload) {
  stockEvents.emit("stock_changed", {
    product_id: null,
    location_id: null,
    movement_type: "internal_transfer",
    reference_type: "internal_transfers",
    reference_id: _payload.reference_id,
    quantity_change: null,
  });
}

function buildTransferFilters({ status, from, to }, params) {
  const conditions = [];

  if (status) {
    params.push(status);
    conditions.push(`t.status = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`t.created_at >= $${params.length}`);
  }

  if (to) {
    params.push(to);
    conditions.push(`t.created_at <= $${params.length}`);
  }

  return conditions;
}

async function loadTransfer(transfer_id, client = pool) {
  const { rows } = await client.query(
    "SELECT * FROM internal_transfers WHERE transfer_id = $1",
    [Number(transfer_id)]
  );
  return rows[0] || null;
}

async function getAllTransfers({ status, from, to, page = 1, limit = 20 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = buildTransferFilters({ status, from, to }, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(safeLimit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT t.transfer_id, t.reference_number, t.status, t.created_at,
           fl.location_name AS from_location_name, fl.short_code AS from_short_code,
           tl.location_name AS to_location_name, tl.short_code AS to_short_code,
           fw.warehouse_name AS from_warehouse, tw.warehouse_name AS to_warehouse
    FROM internal_transfers t
    JOIN locations fl ON fl.location_id = t.from_location_id
    JOIN locations tl ON tl.location_id = t.to_location_id
    JOIN warehouses fw ON fw.warehouse_id = fl.warehouse_id
    JOIN warehouses tw ON tw.warehouse_id = tl.warehouse_id
    ${whereClause}
    ORDER BY t.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = buildTransferFilters({ status, from, to }, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";
  const countQuery = `SELECT COUNT(*)::int AS total FROM internal_transfers t ${countWhereClause}`;

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(query, params),
    pool.query(countQuery, countParams),
  ]);

  return {
    data: rows,
    total: countRows[0]?.total || 0,
    page: safePage,
    limit: safeLimit,
  };
}

async function getTransferById(transfer_id) {
  const headerQuery = `
    SELECT t.*, 
           fl.location_name AS from_location_name, fl.short_code AS from_short_code,
           tl.location_name AS to_location_name, tl.short_code AS to_short_code,
           fw.warehouse_name AS from_warehouse, tw.warehouse_name AS to_warehouse
    FROM internal_transfers t
    JOIN locations fl ON fl.location_id = t.from_location_id
    JOIN locations tl ON tl.location_id = t.to_location_id
    JOIN warehouses fw ON fw.warehouse_id = fl.warehouse_id
    JOIN warehouses tw ON tw.warehouse_id = tl.warehouse_id
    WHERE t.transfer_id = $1
  `;
  const itemQuery = `
    SELECT ti.*, p.name, p.sku
    FROM transfer_items ti
    JOIN products p ON p.product_id = ti.product_id
    WHERE ti.transfer_id = $1
    ORDER BY ti.transfer_item_id ASC
  `;

  const [{ rows: headerRows }, { rows: itemRows }] = await Promise.all([
    pool.query(headerQuery, [Number(transfer_id)]),
    pool.query(itemQuery, [Number(transfer_id)]),
  ]);

  if (!headerRows[0]) {
    return null;
  }

  return {
    ...headerRows[0],
    items: itemRows,
  };
}

async function createTransfer({ from_location_id, to_location_id, created_by }) {
  if (Number(from_location_id) === Number(to_location_id)) {
    throw new Error("Source and destination locations cannot be the same");
  }

  const seqResult = await pool.query("SELECT nextval('seq_transfer_ref') AS seq");
  const reference_number = `WH/TRF/${String(seqResult.rows[0].seq).padStart(5, "0")}`;

  const query = `
    INSERT INTO internal_transfers (
      reference_number, from_location_id, to_location_id, status, created_by
    )
    VALUES ($1, $2, $3, 'draft', $4)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    reference_number,
    Number(from_location_id),
    Number(to_location_id),
    created_by,
  ]);
  return rows[0];
}

async function addTransferItem(transfer_id, { product_id, quantity }) {
  const transfer = await loadTransfer(transfer_id);
  if (!transfer) {
    throw new Error("Transfer not found");
  }
  if (transfer.status !== "draft") {
    throw new Error("Items can only be added to draft transfers");
  }
  if (!quantity || Number(quantity) <= 0) {
    throw new Error("Quantity must be greater than 0");
  }

  const { rows } = await pool.query(
    `INSERT INTO transfer_items (transfer_id, product_id, quantity)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [Number(transfer_id), product_id, Number(quantity)]
  );
  return rows[0];
}

async function removeTransferItem(transfer_id, transfer_item_id) {
  const transfer = await loadTransfer(transfer_id);
  if (!transfer) {
    throw new Error("Transfer not found");
  }
  if (transfer.status !== "draft") {
    throw new Error("Items can only be removed from draft transfers");
  }

  const { rows } = await pool.query(
    `DELETE FROM transfer_items
     WHERE transfer_item_id = $1 AND transfer_id = $2
     RETURNING *`,
    [Number(transfer_item_id), Number(transfer_id)]
  );

  if (!rows[0]) {
    throw new Error("Item not found");
  }
}

async function updateTransferStatus(transfer_id, newStatus) {
  const transfer = await loadTransfer(transfer_id);
  if (!transfer) {
    throw new Error("Transfer not found");
  }

  const allowed = ALLOWED_TRANSITIONS[transfer.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new Error("Invalid status transition");
  }

  const { rows } = await pool.query(
    "UPDATE internal_transfers SET status = $1 WHERE transfer_id = $2 RETURNING *",
    [newStatus, Number(transfer_id)]
  );
  return rows[0];
}

async function validateTransfer(transfer_id, user_id) {
  const transfer = await loadTransfer(transfer_id);
  if (!transfer) {
    throw new Error("Transfer not found");
  }
  if (transfer.status !== "ready") {
    throw new Error("Transfer must be in ready status to validate");
  }

  const itemsResult = await pool.query(
    "SELECT * FROM transfer_items WHERE transfer_id = $1 ORDER BY transfer_item_id ASC",
    [Number(transfer_id)]
  );
  const items = itemsResult.rows;
  if (items.length === 0) {
    throw new Error("Transfer has no items");
  }

  for (const item of items) {
    const stockResult = await pool.query(
      `SELECT free_to_use
       FROM current_stock
       WHERE product_id = $1 AND location_id = $2`,
      [item.product_id, transfer.from_location_id]
    );
    const available = Number(stockResult.rows[0]?.free_to_use || 0);
    if (available < Number(item.quantity)) {
      const error = new Error("Insufficient stock at source location");
      error.product_id = item.product_id;
      error.available = available;
      error.requested = Number(item.quantity);
      throw error;
    }
  }

  const client = await getClient();

  try {
    await client.query("BEGIN");

    for (const item of items) {
      await client.query(
        `INSERT INTO stock_ledger (
           product_id, location_id, from_location_id, to_location_id,
           movement_type, reference_type, reference_id, quantity_change, created_by
         )
         VALUES ($1, $2, $3, $4, 'internal_transfer', 'internal_transfers', $5, $6, $7)`,
        [
          item.product_id,
          transfer.from_location_id,
          transfer.from_location_id,
          transfer.to_location_id,
          Number(transfer_id),
          -Math.abs(Number(item.quantity)),
          user_id,
        ]
      );

      await client.query(
        `INSERT INTO stock_ledger (
           product_id, location_id, from_location_id, to_location_id,
           movement_type, reference_type, reference_id, quantity_change, created_by
         )
         VALUES ($1, $2, $3, $4, 'internal_transfer', 'internal_transfers', $5, $6, $7)`,
        [
          item.product_id,
          transfer.to_location_id,
          transfer.from_location_id,
          transfer.to_location_id,
          Number(transfer_id),
          Math.abs(Number(item.quantity)),
          user_id,
        ]
      );
    }

    await client.query(
      "UPDATE internal_transfers SET status = 'done' WHERE transfer_id = $1",
      [Number(transfer_id)]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  for (const item of items) {
    await invalidateStockCache(item.product_id, transfer.from_location_id);
    await invalidateStockCache(item.product_id, transfer.to_location_id);
  }
  await invalidateDashboardCache();
  notifyStockChanged({
    event: "stock.changed",
    movement_type: "internal_transfer",
    reference_type: "internal_transfers",
    reference_id: Number(transfer_id),
  });

  return getTransferById(transfer_id);
}

module.exports = {
  getAllTransfers,
  getTransferById,
  createTransfer,
  addTransferItem,
  removeTransferItem,
  updateTransferStatus,
  validateTransfer,
};
