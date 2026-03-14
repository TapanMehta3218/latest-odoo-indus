const { Client } = require("pg");
const EventEmitter = require("events");

const stockEvents = new EventEmitter();

async function initPgListener() {
  try {
    const client = new Client({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

    await client.connect();
    await client.query("LISTEN stock_changed");

    client.on("notification", (msg) => {
      try {
        const payload = JSON.parse(msg.payload);
        stockEvents.emit("stock_changed", payload);
      } catch (e) {
        console.error("Failed to parse pg notification", e);
      }
    });

    client.on("error", (err) => console.error("PG listener error:", err));
    console.log("PostgreSQL LISTEN active on channel: stock_changed");
    return client;
  } catch (error) {
    console.error("Failed to initialize PostgreSQL LISTEN:", error);
    return null;
  }
}

module.exports = { stockEvents, initPgListener };
