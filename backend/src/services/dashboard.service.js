const pool = require("../db");
const { getDashboardCache, setDashboardCache } = require("../cache/stock-cache");

function buildCategoryWarehouseFilters({ warehouse_id, category_id }, params, aliases = {}) {
  const conditions = [];

  if (warehouse_id && aliases.locationWarehouse) {
    params.push(Number(warehouse_id));
    conditions.push(`${aliases.locationWarehouse} = $${params.length}`);
  }

  if (category_id && aliases.productCategory) {
    params.push(Number(category_id));
    conditions.push(`${aliases.productCategory} = $${params.length}`);
  }

  return conditions;
}

async function getKPIs({ warehouse_id, category_id }) {
  const cached = await getDashboardCache("kpis");
  if (cached) {
    return cached;
  }

  const skuParams = [];
  const skuConditions = ["cs.on_hand > 0"];
  skuConditions.push(
    ...buildCategoryWarehouseFilters(
      { warehouse_id, category_id },
      skuParams,
      {
        locationWarehouse: "l.warehouse_id",
        productCategory: "p.category_id",
      }
    )
  );

  const totalSkuQuery = `
    SELECT COUNT(DISTINCT cs.product_id)::int AS total_sku_count
    FROM current_stock cs
    JOIN locations l ON l.location_id = cs.location_id
    JOIN products p ON p.product_id = cs.product_id
    WHERE ${skuConditions.join(" AND ")}
  `;

  const lowStockParams = [];
  const lowStockConditions = ["p.is_active = TRUE"];
  lowStockConditions.push(
    ...buildCategoryWarehouseFilters(
      { category_id },
      lowStockParams,
      {
        productCategory: "p.category_id",
      }
    )
  );

  const lowStockQuery = `
    SELECT COUNT(*)::int AS low_stock_count
    FROM products p
    WHERE ${lowStockConditions.join(" AND ")}
      AND (
        SELECT COALESCE(SUM(quantity_change), 0)
        FROM stock_ledger
        WHERE product_id = p.product_id
      ) < p.reorder_level
  `;

  const pendingQuery = `
    SELECT COUNT(*)::int AS pending_documents FROM (
      SELECT receipt_id AS id FROM receipts WHERE status IN ('draft', 'waiting', 'ready')
      UNION ALL
      SELECT delivery_id FROM deliveries WHERE status IN ('draft', 'waiting', 'ready')
      UNION ALL
      SELECT transfer_id FROM internal_transfers WHERE status IN ('draft', 'waiting', 'ready')
      UNION ALL
      SELECT adjustment_id FROM stock_adjustments WHERE status IN ('draft', 'waiting', 'ready')
    ) AS pending
  `;

  const movementsQuery = `
    SELECT COUNT(*)::int AS today_movements
    FROM stock_ledger
    WHERE created_at::date = CURRENT_DATE
  `;

  const [totalSkuResult, lowStockResult, pendingResult, movementsResult] = await Promise.all([
    pool.query(totalSkuQuery, skuParams),
    pool.query(lowStockQuery, lowStockParams),
    pool.query(pendingQuery),
    pool.query(movementsQuery),
  ]);

  const result = {
    total_sku_count: totalSkuResult.rows[0]?.total_sku_count || 0,
    low_stock_count: lowStockResult.rows[0]?.low_stock_count || 0,
    pending_documents: pendingResult.rows[0]?.pending_documents || 0,
    today_movements: movementsResult.rows[0]?.today_movements || 0,
  };

  await setDashboardCache("kpis", result);
  return result;
}

async function getLowStockProducts({ warehouse_id, category_id, page = 1, limit = 20 }) {
  const cached = await getDashboardCache("low_stock");
  if (cached) {
    return cached;
  }

  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = ["p.is_active = TRUE"];
  if (category_id) {
    params.push(Number(category_id));
    conditions.push(`p.category_id = $${params.length}`);
  }

  let warehouseJoin = "";
  if (warehouse_id) {
    params.push(Number(warehouse_id));
    warehouseJoin = `LEFT JOIN locations sl_loc ON sl_loc.location_id = sl.location_id AND sl_loc.warehouse_id = $${params.length}`;
    conditions.push(`sl_loc.location_id IS NOT NULL`);
  }

  params.push(safeLimit);
  const limitIdx = params.length;
  params.push(offset);
  const offsetIdx = params.length;

  const query = `
    SELECT p.product_id, p.sku, p.name, p.reorder_level, p.unit_cost,
           c.category_name,
           COALESCE(SUM(sl.quantity_change), 0) AS on_hand,
           COALESCE(SUM(sl.quantity_change), 0) - COALESCE(res.reserved, 0) AS free_to_use
    FROM products p
    LEFT JOIN stock_ledger sl ON sl.product_id = p.product_id
    ${warehouseJoin}
    LEFT JOIN product_categories c ON c.category_id = p.category_id
    LEFT JOIN (
      SELECT product_id, SUM(reserved_qty) AS reserved
      FROM stock_reservations
      GROUP BY product_id
    ) res ON res.product_id = p.product_id
    WHERE ${conditions.join(" AND ")}
    GROUP BY p.product_id, c.category_name, res.reserved
    HAVING COALESCE(SUM(sl.quantity_change), 0) < p.reorder_level
    ORDER BY on_hand ASC
    LIMIT $${limitIdx} OFFSET $${offsetIdx}
  `;

  const countParams = [];
  const countConditions = ["p.is_active = TRUE"];
  let countWarehouseJoin = "";
  if (category_id) {
    countParams.push(Number(category_id));
    countConditions.push(`p.category_id = $${countParams.length}`);
  }
  if (warehouse_id) {
    countParams.push(Number(warehouse_id));
    countWarehouseJoin = `LEFT JOIN locations sl_loc ON sl_loc.location_id = sl.location_id AND sl_loc.warehouse_id = $${countParams.length}`;
    countConditions.push(`sl_loc.location_id IS NOT NULL`);
  }

  const countQuery = `
    SELECT COUNT(*)::int AS total FROM (
      SELECT p.product_id
      FROM products p
      LEFT JOIN stock_ledger sl ON sl.product_id = p.product_id
      ${countWarehouseJoin}
      WHERE ${countConditions.join(" AND ")}
      GROUP BY p.product_id
      HAVING COALESCE(SUM(sl.quantity_change), 0) < p.reorder_level
    ) low_stock_products
  `;

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(query, params),
    pool.query(countQuery, countParams),
  ]);

  const result = {
    data: rows.map((row) => ({
      product_id: row.product_id,
      sku: row.sku,
      name: row.name,
      reorder_level: Number(row.reorder_level),
      unit_cost: Number(row.unit_cost),
      category_name: row.category_name,
      on_hand: Number(row.on_hand),
      free_to_use: Number(row.free_to_use),
    })),
    total: countRows[0]?.total || 0,
    page: safePage,
    limit: safeLimit,
  };

  await setDashboardCache("low_stock", result);
  return result;
}

async function getMovementTrends({ warehouse_id, from, to }) {
  const params = [from, to];
  let warehouseFilter = "";

  if (warehouse_id) {
    params.push(Number(warehouse_id));
    warehouseFilter = `AND l.warehouse_id = $${params.length}`;
  }

  const query = `
    SELECT DATE(sl.created_at) AS date,
           sl.movement_type,
           SUM(ABS(sl.quantity_change))::int AS total_quantity,
           COUNT(*)::int AS transaction_count
    FROM stock_ledger sl
    LEFT JOIN locations l ON l.location_id = sl.location_id
    WHERE sl.created_at BETWEEN $1 AND $2
    ${warehouseFilter}
    GROUP BY DATE(sl.created_at), sl.movement_type
    ORDER BY date DESC
  `;

  const { rows } = await pool.query(query, params);
  return rows;
}

module.exports = {
  getKPIs,
  getLowStockProducts,
  getMovementTrends,
};
