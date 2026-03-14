const pool = require("../db");

async function getAllCustomers() {
  const { rows } = await pool.query("SELECT * FROM customers ORDER BY customer_name");
  return rows;
}

async function createCustomer({ customer_name, email, phone }) {
  const query = `
    INSERT INTO customers (customer_name, email, phone)
    VALUES ($1, $2, $3)
    RETURNING *
  `;
  const { rows } = await pool.query(query, [customer_name, email ?? null, phone ?? null]);
  return rows[0];
}

async function updateCustomer(customer_id, fields) {
  const allowed = ["customer_name", "email", "phone"];
  const updates = [];
  const values = [];

  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(fields, key)) {
      values.push(fields[key]);
      updates.push(`${key} = $${values.length}`);
    }
  }

  if (updates.length === 0) {
    throw new Error("Customer not found");
  }

  values.push(Number(customer_id));
  const query = `
    UPDATE customers
    SET ${updates.join(", ")}
    WHERE customer_id = $${values.length}
    RETURNING *
  `;
  const { rows } = await pool.query(query, values);
  if (!rows[0]) {
    throw new Error("Customer not found");
  }
  return rows[0];
}

module.exports = {
  getAllCustomers,
  createCustomer,
  updateCustomer,
};
