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

function notifyStockChanged(payload) {
  stockEvents.emit("stock_changed", {
    product_id: null,
    location_id: null,
    movement_type: "receipt",
    reference_type: payload.reference_type,
    reference_id: payload.reference_id,
    quantity_change: null,
  });
}

function buildReceiptFilters({ status, warehouse_id, from, to }, params) {
  const conditions = [];

  if (status) {
    params.push(status);
    conditions.push(`r.status = $${params.length}`);
  }

  if (warehouse_id) {
    params.push(Number(warehouse_id));
    conditions.push(`r.warehouse_id = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`r.created_at >= $${params.length}`);
  }

  if (to) {
    params.push(to);
    conditions.push(`r.created_at <= $${params.length}`);
  }

  return conditions;
}

async function loadReceipt(receipt_id, client = pool) {
  const { rows } = await client.query("SELECT * FROM receipts WHERE receipt_id = $1", [
    Number(receipt_id),
  ]);
  return rows[0] || null;
}

async function getAllReceipts({ status, warehouse_id, from, to, page = 1, limit = 20 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = buildReceiptFilters({ status, warehouse_id, from, to }, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(safeLimit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT r.receipt_id, r.reference_number, r.status, r.scheduled_at, r.created_at,
           s.supplier_name, w.warehouse_name
    FROM receipts r
    JOIN suppliers s ON s.supplier_id = r.supplier_id
    JOIN warehouses w ON w.warehouse_id = r.warehouse_id
    ${whereClause}
    ORDER BY r.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = buildReceiptFilters({ status, warehouse_id, from, to }, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";
  const countQuery = `SELECT COUNT(*)::int AS total FROM receipts r ${countWhereClause}`;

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

async function getReceiptById(receipt_id) {
  const headerQuery = `
    SELECT r.*, s.supplier_name, w.warehouse_name
    FROM receipts r
    JOIN suppliers s ON s.supplier_id = r.supplier_id
    JOIN warehouses w ON w.warehouse_id = r.warehouse_id
    WHERE r.receipt_id = $1
  `;
  const itemQuery = `
    SELECT ri.*, p.name, p.sku, l.location_name
    FROM receipt_items ri
    JOIN products p ON p.product_id = ri.product_id
    LEFT JOIN locations l ON l.location_id = ri.location_id
    WHERE ri.receipt_id = $1
    ORDER BY ri.receipt_item_id ASC
  `;

  const [{ rows: headerRows }, { rows: itemRows }] = await Promise.all([
    pool.query(headerQuery, [Number(receipt_id)]),
    pool.query(itemQuery, [Number(receipt_id)]),
  ]);

  if (!headerRows[0]) {
    return null;
  }

  return {
    ...headerRows[0],
    items: itemRows,
  };
}

async function createReceipt({ supplier_id, warehouse_id, scheduled_at, created_by }) {
  const seqResult = await pool.query("SELECT nextval('seq_receipt_ref') AS seq");
  const reference_number = `WH/IN/${String(seqResult.rows[0].seq).padStart(5, "0")}`;

  const query = `
    INSERT INTO receipts (reference_number, supplier_id, warehouse_id, status, scheduled_at, created_by)
    VALUES ($1, $2, $3, 'draft', $4, $5)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    reference_number,
    supplier_id,
    warehouse_id,
    scheduled_at ?? null,
    created_by,
  ]);
  return rows[0];
}

async function addReceiptItem(receipt_id, { product_id, location_id, quantity, unit_cost }) {
  const receipt = await loadReceipt(receipt_id);
  if (!receipt) {
    throw new Error("Receipt not found");
  }
  if (receipt.status !== "draft") {
    throw new Error("Items can only be added to draft receipts");
  }
  if (!quantity || Number(quantity) <= 0) {
    throw new Error("Quantity must be greater than 0");
  }

  const { rows } = await pool.query(
    `INSERT INTO receipt_items (receipt_id, product_id, location_id, quantity, unit_cost)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [Number(receipt_id), product_id, location_id, Number(quantity), unit_cost ?? 0]
  );
  return rows[0];
}

async function removeReceiptItem(receipt_id, receipt_item_id) {
  const receipt = await loadReceipt(receipt_id);
  if (!receipt) {
    throw new Error("Receipt not found");
  }
  if (receipt.status !== "draft") {
    throw new Error("Items can only be removed from draft receipts");
  }

  const { rows } = await pool.query(
    `DELETE FROM receipt_items
     WHERE receipt_item_id = $1 AND receipt_id = $2
     RETURNING *`,
    [Number(receipt_item_id), Number(receipt_id)]
  );

  if (!rows[0]) {
    throw new Error("Item not found");
  }
}

async function updateReceiptStatus(receipt_id, newStatus) {
  const receipt = await loadReceipt(receipt_id);
  if (!receipt) {
    throw new Error("Receipt not found");
  }

  const allowed = ALLOWED_TRANSITIONS[receipt.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new Error("Invalid status transition");
  }

  const { rows } = await pool.query(
    "UPDATE receipts SET status = $1 WHERE receipt_id = $2 RETURNING *",
    [newStatus, Number(receipt_id)]
  );
  return rows[0];
}

async function validateReceipt(receipt_id, user_id) {
  const receipt = await loadReceipt(receipt_id);
  if (!receipt) {
    throw new Error("Receipt not found");
  }
  if (receipt.status !== "ready") {
    throw new Error("Receipt must be in ready status to validate");
  }

  const itemsResult = await pool.query(
    "SELECT * FROM receipt_items WHERE receipt_id = $1 ORDER BY receipt_item_id ASC",
    [Number(receipt_id)]
  );
  const items = itemsResult.rows;
  if (items.length === 0) {
    throw new Error("Receipt has no items");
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
         VALUES ($1, $2, NULL, NULL, 'receipt', 'receipts', $3, $4, $5)`,
        [
          item.product_id,
          item.location_id,
          Number(receipt_id),
          Math.abs(Number(item.quantity)),
          user_id,
        ]
      );
    }

    await client.query("UPDATE receipts SET status = 'done' WHERE receipt_id = $1", [
      Number(receipt_id),
    ]);

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  for (const item of items) {
    await invalidateStockCache(item.product_id, item.location_id);
  }
  await invalidateDashboardCache();
  notifyStockChanged({ reference_type: "receipts", reference_id: Number(receipt_id) });
  return getReceiptById(receipt_id);
}

module.exports = {
  getAllReceipts,
  getReceiptById,
  createReceipt,
  addReceiptItem,
  removeReceiptItem,
  updateReceiptStatus,
  validateReceipt,
};
