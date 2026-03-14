const pool = require("../db");
const {
  getProductCache,
  setProductCache,
  invalidateProductCache,
} = require("../cache/stock-cache");

function buildProductFilters({ category_id, search, is_active }, params) {
  const conditions = [];

  if (category_id !== undefined && category_id !== null && category_id !== "") {
    params.push(Number(category_id));
    conditions.push(`p.category_id = $${params.length}`);
  }

  if (search !== undefined && search !== null && search !== "") {
    params.push(search);
    const idx = params.length;
    conditions.push(`(p.name ILIKE '%' || $${idx} || '%' OR p.sku ILIKE '%' || $${idx} || '%')`);
  }

  if (is_active !== undefined && is_active !== null && is_active !== "") {
    const active =
      typeof is_active === "boolean" ? is_active : String(is_active).toLowerCase() === "true";
    params.push(active);
    conditions.push(`p.is_active = $${params.length}`);
  }

  return conditions;
}

async function getAllProducts({ category_id, search, is_active, page = 1, limit = 20 }) {
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.max(Number(limit) || 20, 1);
  const offset = (safePage - 1) * safeLimit;

  const params = [];
  const conditions = buildProductFilters({ category_id, search, is_active }, params);
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  params.push(safeLimit);
  const limitParamIndex = params.length;
  params.push(offset);
  const offsetParamIndex = params.length;

  const dataQuery = `
    SELECT
      p.product_id, p.name, p.sku, p.description, p.unit_cost,
      p.is_active, p.reorder_level, p.created_at,
      c.category_id, c.category_name,
      u.uom_id, u.unit_name, u.abbreviation,
      COALESCE(SUM(sl.quantity_change), 0) AS on_hand
    FROM products p
    LEFT JOIN product_categories c ON c.category_id = p.category_id
    LEFT JOIN units_of_measure u ON u.uom_id = p.uom_id
    LEFT JOIN stock_ledger sl ON sl.product_id = p.product_id
    ${whereClause}
    GROUP BY p.product_id, c.category_id, u.uom_id
    ORDER BY p.name ASC
    LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}
  `;

  const countParams = [];
  const countConditions = buildProductFilters({ category_id, search, is_active }, countParams);
  const countWhereClause = countConditions.length ? `WHERE ${countConditions.join(" AND ")}` : "";

  const countQuery = `
    SELECT COUNT(*)::int AS total
    FROM products p
    ${countWhereClause}
  `;

  const [{ rows }, { rows: countRows }] = await Promise.all([
    pool.query(dataQuery, params),
    pool.query(countQuery, countParams),
  ]);

  const data = rows.map((row) => {
    const onHand = Number(row.on_hand || 0);
    const reorderLevel = Number(row.reorder_level || 0);
    return {
      ...row,
      on_hand: onHand,
      low_stock: onHand < reorderLevel,
    };
  });

  return {
    data,
    total: countRows[0]?.total || 0,
    page: safePage,
    limit: safeLimit,
  };
}

async function getProductById(product_id) {
  const cached = await getProductCache(product_id);
  if (cached) {
    return cached;
  }

  const query = `
    SELECT
      p.product_id, p.name, p.sku, p.description, p.unit_cost,
      p.is_active, p.reorder_level, p.created_at,
      c.category_id, c.category_name,
      u.uom_id, u.unit_name, u.abbreviation,
      COALESCE(SUM(sl.quantity_change), 0) AS on_hand
    FROM products p
    LEFT JOIN product_categories c ON c.category_id = p.category_id
    LEFT JOIN units_of_measure u ON u.uom_id = p.uom_id
    LEFT JOIN stock_ledger sl ON sl.product_id = p.product_id
    WHERE p.product_id = $1
    GROUP BY p.product_id, c.category_id, u.uom_id
  `;

  const { rows } = await pool.query(query, [Number(product_id)]);
  if (!rows[0]) {
    return null;
  }

  const onHand = Number(rows[0].on_hand || 0);
  const reorderLevel = Number(rows[0].reorder_level || 0);

  const result = {
    ...rows[0],
    on_hand: onHand,
    low_stock: onHand < reorderLevel,
  };

  await setProductCache(product_id, result);
  return result;
}

async function createProduct({
  name,
  sku,
  description,
  category_id,
  uom_id,
  unit_cost,
  reorder_level,
}) {
  const query = `
    INSERT INTO products (name, sku, description, category_id, uom_id, unit_cost, is_active, reorder_level)
    VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7)
    RETURNING *
  `;

  try {
    const { rows } = await pool.query(query, [
      name,
      sku,
      description ?? null,
      category_id ?? null,
      uom_id ?? null,
      unit_cost ?? 0,
      reorder_level ?? 0,
    ]);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("SKU already exists");
    }
    throw error;
  }
}

async function updateProduct(product_id, fields) {
  const allowed = [
    "name",
    "sku",
    "description",
    "category_id",
    "uom_id",
    "unit_cost",
    "is_active",
    "reorder_level",
  ];

  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      values.push(fields[key]);
      updates.push(`${key} = $${values.length}`);
    }
  }

  if (updates.length === 0) {
    throw new Error("Product not found");
  }

  values.push(Number(product_id));

  const query = `
    UPDATE products
    SET ${updates.join(", ")}
    WHERE product_id = $${values.length}
    RETURNING *
  `;

  try {
    const { rows } = await pool.query(query, values);
    if (!rows[0]) {
      throw new Error("Product not found");
    }
    await invalidateProductCache(product_id);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("SKU already exists");
    }
    throw error;
  }
}

async function deleteProduct(product_id) {
  const id = Number(product_id);
  const checks = [
    "SELECT 1 FROM receipt_items WHERE product_id = $1 LIMIT 1",
    "SELECT 1 FROM delivery_items WHERE product_id = $1 LIMIT 1",
    "SELECT 1 FROM transfer_items WHERE product_id = $1 LIMIT 1",
    "SELECT 1 FROM adjustment_items WHERE product_id = $1 LIMIT 1",
  ];

  for (const query of checks) {
    const { rows } = await pool.query(query, [id]);
    if (rows[0]) {
      throw new Error("Product is used in existing transactions");
    }
  }

  await pool.query("DELETE FROM products WHERE product_id = $1", [id]);
}

module.exports = {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
