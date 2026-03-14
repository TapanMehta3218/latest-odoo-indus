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
    movement_type: "adjustment",
    reference_type: "stock_adjustments",
    reference_id: _payload.reference_id,
    quantity_change: null,
  });
}

function buildAdjustmentFilters({ status, location_id, from, to }, params) {
  const conditions = [];

  if (status) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }

  if (location_id) {
    params.push(Number(location_id));
    conditions.push(`a.location_id = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`a.created_at >= $${params.length}`);
  }

  if (to) {
    params.push(to);
    conditions.push(`a.created_at <= $${params.length}`);
  }

  return conditions;
}

async function loadAdjustment(adjustment_id, client = pool) {
  const { rows } = await client.query(
    "SELECT * FROM stock_adjustments WHERE adjustment_id = $1",
    [Number(adjustment_id)]
  );
  return rows[0] || null;
}

async function getSystemQuantity(product_id, adjustment_id, client = pool) {
  const query = `
    SELECT COALESCE(SUM(quantity_change), 0) AS system_quantity
    FROM stock_ledger
    WHERE product_id = $1
      AND location_id = (
        SELECT location_id
        FROM stock_adjustments
        WHERE adjustment_id = $2
      )
  `;
  const { rows } = await client.query(query, [product_id, Number(adjustment_id)]);
  return Number(rows[0]?.system_quantity || 0);
}

async function getAllAdjustments({ status, location_id, from, to, page = 1, limit = 20 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = buildAdjustmentFilters({ status, location_id, from, to }, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(safeLimit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT a.adjustment_id, a.reference_number, a.status, a.reason, a.created_at,
           l.location_name, l.short_code, w.warehouse_name
    FROM stock_adjustments a
    JOIN locations l ON l.location_id = a.location_id
    JOIN warehouses w ON w.warehouse_id = l.warehouse_id
    ${whereClause}
    ORDER BY a.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = buildAdjustmentFilters({ status, location_id, from, to }, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";
  const countQuery = `SELECT COUNT(*)::int AS total FROM stock_adjustments a ${countWhereClause}`;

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

async function getAdjustmentById(adjustment_id) {
  const headerQuery = `
    SELECT a.*, l.location_name, l.short_code, w.warehouse_name
    FROM stock_adjustments a
    JOIN locations l ON l.location_id = a.location_id
    JOIN warehouses w ON w.warehouse_id = l.warehouse_id
    WHERE a.adjustment_id = $1
  `;
  const itemQuery = `
    SELECT ai.*, p.product_id, p.name, p.sku
    FROM adjustment_items ai
    JOIN products p ON p.product_id = ai.product_id
    WHERE ai.adjustment_id = $1
    ORDER BY ai.adjustment_item_id ASC
  `;

  const [{ rows: headerRows }, { rows: itemRows }] = await Promise.all([
    pool.query(headerQuery, [Number(adjustment_id)]),
    pool.query(itemQuery, [Number(adjustment_id)]),
  ]);

  if (!headerRows[0]) {
    return null;
  }

  return {
    ...headerRows[0],
    items: itemRows,
  };
}

async function createAdjustment({ location_id, reason, created_by }) {
  const seqResult = await pool.query("SELECT nextval('seq_adjustment_ref') AS seq");
  const reference_number = `WH/ADJ/${String(seqResult.rows[0].seq).padStart(5, "0")}`;

  const query = `
    INSERT INTO stock_adjustments (reference_number, location_id, status, reason, created_by)
    VALUES ($1, $2, 'draft', $3, $4)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    reference_number,
    Number(location_id),
    reason ?? null,
    created_by,
  ]);
  return rows[0];
}

async function addAdjustmentItem(adjustment_id, { product_id, counted_quantity }) {
  const adjustment = await loadAdjustment(adjustment_id);
  if (!adjustment) {
    throw new Error("Adjustment not found");
  }
  if (adjustment.status !== "draft") {
    throw new Error("Items can only be added to draft adjustments");
  }
  if (Number(counted_quantity) < 0) {
    throw new Error("Counted quantity cannot be negative");
  }

  const system_quantity = await getSystemQuantity(product_id, adjustment_id);

  const query = `
    INSERT INTO adjustment_items
      (adjustment_id, product_id, counted_quantity, system_quantity)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;
  const { rows } = await pool.query(query, [
    Number(adjustment_id),
    product_id,
    Number(counted_quantity),
    system_quantity,
  ]);
  return rows[0];
}

async function removeAdjustmentItem(adjustment_id, adjustment_item_id) {
  const adjustment = await loadAdjustment(adjustment_id);
  if (!adjustment) {
    throw new Error("Adjustment not found");
  }
  if (adjustment.status !== "draft") {
    throw new Error("Items can only be removed from draft adjustments");
  }

  const { rows } = await pool.query(
    `DELETE FROM adjustment_items
     WHERE adjustment_item_id = $1 AND adjustment_id = $2
     RETURNING *`,
    [Number(adjustment_item_id), Number(adjustment_id)]
  );

  if (!rows[0]) {
    throw new Error("Item not found");
  }
}

async function updateAdjustmentStatus(adjustment_id, newStatus) {
  const adjustment = await loadAdjustment(adjustment_id);
  if (!adjustment) {
    throw new Error("Adjustment not found");
  }

  const allowed = ALLOWED_TRANSITIONS[adjustment.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new Error("Invalid status transition");
  }

  const { rows } = await pool.query(
    "UPDATE stock_adjustments SET status = $1 WHERE adjustment_id = $2 RETURNING *",
    [newStatus, Number(adjustment_id)]
  );
  return rows[0];
}

async function validateAdjustment(adjustment_id, user_id) {
  const adjustment = await loadAdjustment(adjustment_id);
  if (!adjustment) {
    throw new Error("Adjustment not found");
  }
  if (adjustment.status !== "ready") {
    throw new Error("Adjustment must be in ready status to validate");
  }

  const itemsResult = await pool.query(
    "SELECT * FROM adjustment_items WHERE adjustment_id = $1 ORDER BY adjustment_item_id ASC",
    [Number(adjustment_id)]
  );
  const items = itemsResult.rows;
  if (items.length === 0) {
    throw new Error("Adjustment has no items");
  }

  const client = await getClient();

  try {
    await client.query("BEGIN");

    for (const item of items) {
      const liveSystemQuantity = await getSystemQuantity(item.product_id, adjustment_id, client);
      const difference = Number(item.counted_quantity) - Number(liveSystemQuantity);

      if (difference !== 0) {
        await client.query(
          `INSERT INTO stock_ledger (
             product_id, location_id, from_location_id, to_location_id,
             movement_type, reference_type, reference_id, quantity_change, created_by
           )
           VALUES ($1, $2, NULL, NULL, 'adjustment', 'stock_adjustments', $3, $4, $5)`,
          [
            item.product_id,
            adjustment.location_id,
            Number(adjustment_id),
            difference,
            user_id,
          ]
        );
      }
    }

    await client.query(
      "UPDATE stock_adjustments SET status = 'done' WHERE adjustment_id = $1",
      [Number(adjustment_id)]
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  for (const item of items) {
    await invalidateStockCache(item.product_id, adjustment.location_id);
  }
  await invalidateDashboardCache();
  notifyStockChanged({
    event: "stock.changed",
    movement_type: "adjustment",
    reference_type: "stock_adjustments",
    reference_id: Number(adjustment_id),
  });

  return getAdjustmentById(adjustment_id);
}

module.exports = {
  getAllAdjustments,
  getAdjustmentById,
  createAdjustment,
  addAdjustmentItem,
  removeAdjustmentItem,
  updateAdjustmentStatus,
  validateAdjustment,
};
