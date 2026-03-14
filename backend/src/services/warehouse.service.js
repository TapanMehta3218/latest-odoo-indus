const pool = require("../db");

async function getAllWarehouses() {
  const query = `
    SELECT warehouse_id, warehouse_name, short_code, address
    FROM warehouses
    ORDER BY warehouse_name
  `;
  const { rows } = await pool.query(query);
  return rows;
}

async function createWarehouse({ warehouse_name, short_code, address }) {
  try {
    const query = `
      INSERT INTO warehouses (warehouse_name, short_code, address)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [
      warehouse_name,
      short_code ?? null,
      address ?? null,
    ]);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Warehouse short code already exists");
    }
    throw error;
  }
}

async function updateWarehouse(warehouse_id, fields) {
  const allowed = ["warehouse_name", "short_code", "address"];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      values.push(fields[key]);
      updates.push(`${key} = $${values.length}`);
    }
  }

  if (updates.length === 0) {
    throw new Error("Warehouse not found");
  }

  values.push(Number(warehouse_id));

  try {
    const query = `
      UPDATE warehouses
      SET ${updates.join(", ")}
      WHERE warehouse_id = $${values.length}
      RETURNING *
    `;
    const { rows } = await pool.query(query, values);
    if (!rows[0]) {
      throw new Error("Warehouse not found");
    }
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      throw new Error("Warehouse short code already exists");
    }
    throw error;
  }
}

module.exports = {
  getAllWarehouses,
  createWarehouse,
  updateWarehouse,
};
