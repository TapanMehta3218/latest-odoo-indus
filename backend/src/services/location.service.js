const pool = require("../db");

async function getAllLocations({ warehouse_id }) {
  const query = `
    SELECT location_id, warehouse_id, location_name, short_code
    FROM locations
    WHERE warehouse_id = $1
    ORDER BY location_name
  `;
  const { rows } = await pool.query(query, [Number(warehouse_id)]);
  return rows;
}

async function getLocationById(location_id) {
  const { rows } = await pool.query("SELECT * FROM locations WHERE location_id = $1", [
    Number(location_id),
  ]);
  return rows[0] || null;
}

async function createLocation({ warehouse_id, location_name, short_code }) {
  try {
    const query = `
      INSERT INTO locations (warehouse_id, location_name, short_code)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const { rows } = await pool.query(query, [
      Number(warehouse_id),
      location_name,
      short_code ?? null,
    ]);
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      const detail = error.detail || "";
      const constraint = error.constraint || "";
      if (
        detail.includes("uq_location_name_per_warehouse") ||
        constraint === "uq_location_name_per_warehouse"
      ) {
        throw new Error("Location name already exists in this warehouse");
      }
      if (
        detail.includes("warehouse_id, short_code") ||
        detail.includes("(warehouse_id, short_code)")
      ) {
        throw new Error("Short code already exists in this warehouse");
      }
    }
    throw error;
  }
}

async function updateLocation(location_id, fields) {
  const allowed = ["location_name", "short_code"];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      values.push(fields[key]);
      updates.push(`${key} = $${values.length}`);
    }
  }

  if (updates.length === 0) {
    throw new Error("Location not found");
  }

  values.push(Number(location_id));

  try {
    const query = `
      UPDATE locations
      SET ${updates.join(", ")}
      WHERE location_id = $${values.length}
      RETURNING *
    `;
    const { rows } = await pool.query(query, values);
    if (!rows[0]) {
      throw new Error("Location not found");
    }
    return rows[0];
  } catch (error) {
    if (error.code === "23505") {
      const detail = error.detail || "";
      const constraint = error.constraint || "";
      if (
        detail.includes("uq_location_name_per_warehouse") ||
        constraint === "uq_location_name_per_warehouse"
      ) {
        throw new Error("Location name already exists in this warehouse");
      }
      if (
        detail.includes("warehouse_id, short_code") ||
        detail.includes("(warehouse_id, short_code)")
      ) {
        throw new Error("Short code already exists in this warehouse");
      }
    }
    throw error;
  }
}

module.exports = {
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
};
