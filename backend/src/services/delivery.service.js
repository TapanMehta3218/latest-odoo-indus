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
    movement_type: "delivery",
    reference_type: "deliveries",
    reference_id: _payload.reference_id,
    quantity_change: null,
  });
}

function buildFilters({ status, warehouse_id, from, to }, params, alias = "d") {
  const conditions = [];

  if (status) {
    params.push(status);
    conditions.push(`${alias}.status = $${params.length}`);
  }

  if (warehouse_id) {
    params.push(Number(warehouse_id));
    conditions.push(`${alias}.warehouse_id = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`${alias}.created_at >= $${params.length}`);
  }

  if (to) {
    params.push(to);
    conditions.push(`${alias}.created_at <= $${params.length}`);
  }

  return conditions;
}

async function loadDelivery(delivery_id, client = pool) {
  const { rows } = await client.query("SELECT * FROM deliveries WHERE delivery_id = $1", [
    Number(delivery_id),
  ]);
  return rows[0] || null;
}

async function getAllDeliveries({ status, warehouse_id, from, to, page = 1, limit = 20 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = buildFilters({ status, warehouse_id, from, to }, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(safeLimit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT d.delivery_id, d.reference_number, d.status, d.scheduled_at,
           d.delivery_type, d.created_at,
           c.customer_name, w.warehouse_name
    FROM deliveries d
    JOIN customers c ON c.customer_id = d.customer_id
    JOIN warehouses w ON w.warehouse_id = d.warehouse_id
    ${whereClause}
    ORDER BY d.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = buildFilters({ status, warehouse_id, from, to }, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";
  const countQuery = `SELECT COUNT(*)::int AS total FROM deliveries d ${countWhereClause}`;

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

async function getDeliveryById(delivery_id) {
  const headerQuery = `
    SELECT d.*, c.customer_name, w.warehouse_name
    FROM deliveries d
    JOIN customers c ON c.customer_id = d.customer_id
    JOIN warehouses w ON w.warehouse_id = d.warehouse_id
    WHERE d.delivery_id = $1
  `;
  const itemQuery = `
    SELECT di.*, p.name, p.sku, l.location_name
    FROM delivery_items di
    JOIN products p ON p.product_id = di.product_id
    LEFT JOIN locations l ON l.location_id = di.location_id
    WHERE di.delivery_id = $1
    ORDER BY di.delivery_item_id ASC
  `;

  const [{ rows: headerRows }, { rows: itemRows }] = await Promise.all([
    pool.query(headerQuery, [Number(delivery_id)]),
    pool.query(itemQuery, [Number(delivery_id)]),
  ]);

  if (!headerRows[0]) {
    return null;
  }

  return {
    ...headerRows[0],
    items: itemRows,
  };
}

async function createDelivery({ customer_id, warehouse_id, scheduled_at, delivery_type, created_by }) {
  const seqResult = await pool.query("SELECT nextval('seq_delivery_ref') AS seq");
  const reference_number = `WH/OUT/${String(seqResult.rows[0].seq).padStart(5, "0")}`;

  const query = `
    INSERT INTO deliveries (
      reference_number, customer_id, warehouse_id, status,
      scheduled_at, delivery_type, created_by
    )
    VALUES ($1, $2, $3, 'draft', $4, $5, $6)
    RETURNING *
  `;

  const { rows } = await pool.query(query, [
    reference_number,
    customer_id,
    warehouse_id,
    scheduled_at ?? null,
    delivery_type ?? null,
    created_by,
  ]);
  return rows[0];
}

async function addDeliveryItem(delivery_id, { product_id, location_id, quantity }) {
  const delivery = await loadDelivery(delivery_id);
  if (!delivery) {
    throw new Error("Delivery not found");
  }
  if (delivery.status !== "draft") {
    throw new Error("Items can only be added to draft deliveries");
  }
  if (!quantity || Number(quantity) <= 0) {
    throw new Error("Quantity must be greater than 0");
  }

  const query = `
    INSERT INTO delivery_items (delivery_id, product_id, location_id, quantity)
    VALUES ($1, $2, $3, $4)
    RETURNING *
  `;
  const { rows } = await pool.query(query, [
    Number(delivery_id),
    product_id,
    location_id,
    Number(quantity),
  ]);
  return rows[0];
}

async function removeDeliveryItem(delivery_id, delivery_item_id) {
  const delivery = await loadDelivery(delivery_id);
  if (!delivery) {
    throw new Error("Delivery not found");
  }
  if (delivery.status !== "draft") {
    throw new Error("Items can only be removed from draft deliveries");
  }

  const { rows } = await pool.query(
    `DELETE FROM delivery_items
     WHERE delivery_item_id = $1 AND delivery_id = $2
     RETURNING *`,
    [Number(delivery_item_id), Number(delivery_id)]
  );

  if (!rows[0]) {
    throw new Error("Item not found");
  }
}

async function updateDeliveryStatus(delivery_id, newStatus) {
  const delivery = await loadDelivery(delivery_id);
  if (!delivery) {
    throw new Error("Delivery not found");
  }

  const allowed = ALLOWED_TRANSITIONS[delivery.status] || [];
  if (!allowed.includes(newStatus)) {
    throw new Error("Invalid status transition");
  }

  const { rows } = await pool.query(
    "UPDATE deliveries SET status = $1 WHERE delivery_id = $2 RETURNING *",
    [newStatus, Number(delivery_id)]
  );
  return rows[0];
}

async function validateDelivery(delivery_id, user_id) {
  const delivery = await loadDelivery(delivery_id);
  if (!delivery) {
    throw new Error("Delivery not found");
  }
  if (delivery.status !== "ready") {
    throw new Error("Delivery must be in ready status to validate");
  }

  const itemsResult = await pool.query(
    "SELECT * FROM delivery_items WHERE delivery_id = $1 ORDER BY delivery_item_id ASC",
    [Number(delivery_id)]
  );
  const items = itemsResult.rows;
  if (items.length === 0) {
    throw new Error("Delivery has no items");
  }

  for (const item of items) {
    const stockResult = await pool.query(
      `SELECT free_to_use
       FROM current_stock
       WHERE product_id = $1 AND location_id = $2`,
      [item.product_id, item.location_id]
    );
    const available = Number(stockResult.rows[0]?.free_to_use || 0);
    if (available < Number(item.quantity)) {
      const error = new Error("Insufficient stock");
      error.product_id = item.product_id;
      error.location_id = item.location_id;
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
         VALUES ($1, $2, NULL, NULL, 'delivery', 'deliveries', $3, $4, $5)`,
        [
          item.product_id,
          item.location_id,
          Number(delivery_id),
          -Math.abs(Number(item.quantity)),
          user_id,
        ]
      );

      await client.query(
        `DELETE FROM stock_reservations
         WHERE delivery_id = $1 AND product_id = $2 AND location_id = $3`,
        [Number(delivery_id), item.product_id, item.location_id]
      );
    }

    await client.query(
      "UPDATE deliveries SET status = 'done' WHERE delivery_id = $1",
      [Number(delivery_id)]
    );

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
  notifyStockChanged({
    event: "stock.changed",
    movement_type: "delivery",
    reference_type: "deliveries",
    reference_id: Number(delivery_id),
  });

  return getDeliveryById(delivery_id);
}

async function reserveStock(delivery_id, { product_id, location_id, quantity }) {
  const stockResult = await pool.query(
    `SELECT free_to_use
     FROM current_stock
     WHERE product_id = $1 AND location_id = $2`,
    [product_id, location_id]
  );
  const available = Number(stockResult.rows[0]?.free_to_use || 0);
  const requested = Number(quantity);

  if (available < requested) {
    const error = new Error("Insufficient stock");
    error.product_id = product_id;
    error.location_id = location_id;
    error.available = available;
    error.requested = requested;
    throw error;
  }

  const client = await getClient();
  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT reservation_id, reserved_qty
       FROM stock_reservations
       WHERE delivery_id = $1 AND product_id = $2 AND location_id = $3
       ORDER BY reservation_id DESC
       LIMIT 1`,
      [Number(delivery_id), product_id, location_id]
    );

    let row;
    if (existing.rows[0]) {
      const updated = await client.query(
        `UPDATE stock_reservations
         SET reserved_qty = reserved_qty + $1
         WHERE reservation_id = $2
         RETURNING *`,
        [requested, existing.rows[0].reservation_id]
      );
      row = updated.rows[0];
    } else {
      const inserted = await client.query(
        `INSERT INTO stock_reservations (product_id, location_id, delivery_id, reserved_qty)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [product_id, location_id, Number(delivery_id), requested]
      );
      row = inserted.rows[0];
    }

    await client.query("COMMIT");
    return row;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function releaseReservation(delivery_id) {
  await pool.query("DELETE FROM stock_reservations WHERE delivery_id = $1", [
    Number(delivery_id),
  ]);
}

module.exports = {
  getAllDeliveries,
  getDeliveryById,
  createDelivery,
  addDeliveryItem,
  removeDeliveryItem,
  updateDeliveryStatus,
  validateDelivery,
  reserveStock,
  releaseReservation,
};
