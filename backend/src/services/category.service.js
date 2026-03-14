const pool = require("../db");

async function getAllCategories() {
  const query = `
    SELECT category_id, category_name, description
    FROM product_categories
    ORDER BY category_name
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function createCategory({ category_name, description }) {
  try {
    const query = `
      INSERT INTO product_categories (category_name, description)
      VALUES ($1, $2)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [category_name, description ?? null]);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Category name already exists");
    }
    throw error;
  }
}

async function updateCategory(category_id, { category_name, description }) {
  const updates = [];
  const values = [];

  if (category_name !== undefined) {
    values.push(category_name);
    updates.push(`category_name = $${values.length}`);
  }
  if (description !== undefined) {
    values.push(description);
    updates.push(`description = $${values.length}`);
  }

  if (updates.length === 0) {
    throw new Error("Category not found");
  }

  values.push(category_id);

  try {
    const query = `
      UPDATE product_categories
      SET ${updates.join(", ")}
      WHERE category_id = $${values.length}
      RETURNING *
    `;
    const { rows } = await pool.query(query, values);
    if (!rows[0]) {
      throw new Error("Category not found");
    }
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Category name already exists");
    }
    throw error;
  }
}

async function deleteCategory(category_id) {
  const inUseQuery = "SELECT 1 FROM products WHERE category_id = $1 LIMIT 1";
  const { rows: inUseRows } = await pool.query(inUseQuery, [category_id]);

  if (inUseRows[0]) {
    throw new Error("Category is in use by one or more products");
  }

  await pool.query("DELETE FROM product_categories WHERE category_id = $1", [
    category_id,
  ]);
}

module.exports = {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
