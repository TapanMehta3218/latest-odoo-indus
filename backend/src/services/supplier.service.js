const pool = require("../db");

async function getAllSuppliers() {
  const { rows } = await pool.query("SELECT * FROM suppliers ORDER BY supplier_name");
  return rows;
}

async function createSupplier({ supplier_name, contact_email, phone }) {
  const query = `
    INSERT INTO suppliers (supplier_name, contact_email, phone)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const { rows } = await pool.query(query, [
    supplier_name,
    contact_email ?? null,
    phone ?? null,
  ]);
  return rows[0];
}

async function updateSupplier(supplier_id, fields) {
  const allowed = ["supplier_name", "contact_email", "phone"];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      values.push(fields[key]);
      updates.push(`${key} = $${values.length}`);
    }
  }

  if (updates.length === 0) {
    throw new Error("Supplier not found");
  }

  values.push(Number(supplier_id));
  const query = `
    UPDATE suppliers
    SET ${updates.join(", ")}
    WHERE supplier_id = $${values.length}
    RETURNING *
  `;
  const { rows } = await pool.query(query, values);
  if (!rows[0]) {
    throw new Error("Supplier not found");
  }
  return rows[0];
}

module.exports = {
  getAllSuppliers,
  createSupplier,
  updateSupplier,
};
