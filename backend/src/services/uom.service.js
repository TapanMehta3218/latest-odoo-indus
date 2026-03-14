const pool = require("../db");

async function getAllUOM() {
  const query = `
    SELECT uom_id, unit_name, abbreviation
    FROM units_of_measure
    ORDER BY unit_name
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function createUOM({ unit_name, abbreviation }) {
  try {
    const query = `
      INSERT INTO units_of_measure (unit_name, abbreviation)
      VALUES ($1, $2)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [unit_name, abbreviation ?? null]);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Unit name or abbreviation already exists");
    }
    throw error;
  }
}

async function updateUOM(uom_id, { unit_name, abbreviation }) {
  const updates = [];
  const values = [];

  if (unit_name !== undefined) {
    values.push(unit_name);
    updates.push(`unit_name = $${values.length}`);
  }
  if (abbreviation !== undefined) {
    values.push(abbreviation);
    updates.push(`abbreviation = $${values.length}`);
  }

  if (updates.length === 0) {
    throw new Error("UOM not found");
  }

  values.push(uom_id);

  try {
    const query = `
      UPDATE units_of_measure
      SET ${updates.join(", ")}
      WHERE uom_id = $${values.length}
      RETURNING *
    `;
    const { rows } = await pool.query(query, values);
    if (!rows[0]) {
      throw new Error("UOM not found");
    }
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Unit name or abbreviation already exists");
    }
    throw error;
  }
}

async function deleteUOM(uom_id) {
  const inUseQuery = "SELECT 1 FROM products WHERE uom_id = $1 LIMIT 1";
  const { rows: inUseRows } = await pool.query(inUseQuery, [uom_id]);

  if (inUseRows[0]) {
    throw new Error("UOM is in use by one or more products");
  }

  await pool.query("DELETE FROM units_of_measure WHERE uom_id = $1", [uom_id]);
}

module.exports = {
  getAllUOM,
  createUOM,
  updateUOM,
  deleteUOM,
};
