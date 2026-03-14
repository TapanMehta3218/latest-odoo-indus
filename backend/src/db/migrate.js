const fs = require("fs");
const path = require("path");
const pool = require("./index");

async function runMigration() {
  const migrationPath = path.resolve(__dirname, "migrations", "001_initial_inventory_schema.sql");

  try {
    const sql = fs.readFileSync(migrationPath, "utf8");
    await pool.query(sql);
    console.log("Migration successful");
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

runMigration();
