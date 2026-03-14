const pool = require("../db");
const { getStockCache, setStockCache } = require("../cache/stock-cache");

function buildLedgerFilters(
  { product_id, location_id, warehouse_id, movement_type, reference_type, from, to },
  params
) {
  const conditions = [];

  if (product_id) {
    params.push(Number(product_id));
    conditions.push(`sl.product_id = $${params.length}`);
  }

  if (location_id) {
    params.push(Number(location_id));
    conditions.push(`sl.location_id = $${params.length}`);
  }

  if (warehouse_id) {
    params.push(Number(warehouse_id));
    conditions.push(`w.warehouse_id = $${params.length}`);
  }

  if (movement_type) {
    params.push(movement_type);
    conditions.push(`sl.movement_type = $${params.length}`);
  }

  if (reference_type) {
    params.push(reference_type);
    conditions.push(`sl.reference_type = $${params.length}`);
  }

  if (from) {
    params.push(from);
    conditions.push(`sl.created_at >= $${params.length}`);
  }

  if (to) {
    params.push(to);
    conditions.push(`sl.created_at <= $${params.length}`);
  }

  return conditions;
}

function shapeLedgerRow(row) {
  return {
    ledger_id: row.ledger_id,
    movement_type: row.movement_type,
    reference_type: row.reference_type,
    reference_id: row.reference_id,
    quantity_change: Number(row.quantity_change),
    created_at: row.created_at,
    product: {
      product_id: row.product_id,
      name: row.product_name,
      sku: row.sku,
    },
    location: row.location_id
      ? {
          location_id: row.location_id,
          location_name: row.location_name,
          short_code: row.location_short_code,
          warehouse_id: row.warehouse_id,
          warehouse_name: row.warehouse_name,
        }
      : null,
    from_location: row.from_location_id
      ? {
          location_id: row.from_location_id,
          location_name: row.from_location_name,
        }
      : null,
    to_location: row.to_location_id
      ? {
          location_id: row.to_location_id,
          location_name: row.to_location_name,
        }
      : null,
    actor: row.actor_id
      ? {
          user_id: row.actor_id,
          name: row.actor_name,
        }
      : null,
  };
}

async function getLedger(filters) {
  const page = Math.max(Number(filters.page) || 1, 1);
  const limit = Math.max(Number(filters.limit) || 50, 1);
  const offset = (page - 1) * limit;

  const params = [];
  const conditions = buildLedgerFilters(filters, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(limit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT
      sl.ledger_id, sl.movement_type, sl.reference_type, sl.reference_id,
      sl.quantity_change, sl.created_at,
      p.product_id, p.name AS product_name, p.sku,
      loc.location_id, loc.location_name, loc.short_code AS location_short_code,
      w.warehouse_id, w.warehouse_name,
      fl.location_id AS from_location_id, fl.location_name AS from_location_name,
      tl.location_id AS to_location_id, tl.location_name AS to_location_name,
      u.user_id AS actor_id, u.name AS actor_name
    FROM stock_ledger sl
    JOIN products p ON p.product_id = sl.product_id
    LEFT JOIN locations loc ON loc.location_id = sl.location_id
    LEFT JOIN warehouses w ON w.warehouse_id = loc.warehouse_id
    LEFT JOIN locations fl ON fl.location_id = sl.from_location_id
    LEFT JOIN locations tl ON tl.location_id = sl.to_location_id
    LEFT JOIN users u ON u.user_id = sl.created_by
    ${whereClause}
    ORDER BY sl.created_at DESC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = buildLedgerFilters(filters, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";
  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM stock_ledger sl
    JOIN products p ON p.product_id = sl.product_id
    LEFT JOIN locations loc ON loc.location_id = sl.location_id
    LEFT JOIN warehouses w ON w.warehouse_id = loc.warehouse_id
    ${countWhereClause}
  `;

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(query, params),
    pool.query(countQuery, countParams),
  ]);

  return {
    data: rows.map(shapeLedgerRow),
    total: countRows[0]?.total || 0,
    page,
    limit,
  };
}

async function getCurrentStock({ product_id, location_id }) {
  if (!product_id || !location_id) {
    throw new Error("product_id and location_id are required");
  }

  const cached = await getStockCache(product_id, location_id);
  if (cached) {
    return cached;
  }

  const query = `
    SELECT product_id, location_id, on_hand, free_to_use
    FROM current_stock
    WHERE product_id = $1 AND location_id = $2
  `;
  const { rows } = await pool.query(query, [Number(product_id), Number(location_id)]);

  if (!rows[0]) {
    const result = {
      product_id: Number(product_id),
      location_id: Number(location_id),
      on_hand: 0,
      free_to_use: 0,
    };
    await setStockCache(product_id, location_id, result);
    return result;
  }

  const result = {
    product_id: rows[0].product_id,
    location_id: rows[0].location_id,
    on_hand: Number(rows[0].on_hand),
    free_to_use: Number(rows[0].free_to_use),
  };
  await setStockCache(product_id, location_id, result);
  return result;
}

async function getStockByLocation(location_id) {
  const query = `
    SELECT cs.product_id, cs.on_hand, cs.free_to_use,
           p.name, p.sku, p.reorder_level,
           (cs.on_hand < p.reorder_level) AS low_stock
    FROM current_stock cs
    JOIN products p ON p.product_id = cs.product_id
    WHERE cs.location_id = $1
    ORDER BY p.name
  `;

  const { rows } = await pool.query(query, [Number(location_id)]);
  return rows.map((row) => ({
    product_id: row.product_id,
    on_hand: Number(row.on_hand),
    free_to_use: Number(row.free_to_use),
    name: row.name,
    sku: row.sku,
    reorder_level: Number(row.reorder_level),
    low_stock: row.low_stock,
  }));
}

module.exports = {
  getLedger,
  getCurrentStock,
  getStockByLocation,
};
