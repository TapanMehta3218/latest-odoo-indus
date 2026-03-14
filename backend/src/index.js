require("dotenv/config");
const express = require("express");
const cors = require("cors");
const http = require("http");
const { initPgListener } = require("./realtime/pg-listener");
const { initWsGateway } = require("./realtime/ws-gateway");

const app = express();

// ─── CORS ──────────────────────────────────────────────────────
// CORS_ORIGIN can be a comma-separated list of allowed origins.
// Defaults to the Vite dev server so development works out of the box.
const rawOrigins = process.env.CORS_ORIGIN || "http://localhost:8080,http://localhost:5173";
const allowedOrigins = rawOrigins.split(",").map((o) => o.trim()).filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (curl, Postman, server-to-server)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error(`CORS: origin '${origin}' not allowed`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.use("/auth",        require("./routes/auth.routes"));
app.use("/categories",  require("./routes/category.routes"));
app.use("/uom",         require("./routes/uom.routes"));
app.use("/products",    require("./routes/product.routes"));
app.use("/warehouses",  require("./routes/warehouse.routes"));
app.use("/locations",   require("./routes/location.routes"));
app.use("/suppliers",   require("./routes/supplier.routes"));
app.use("/customers",   require("./routes/customer.routes"));
app.use("/receipts",    require("./routes/receipt.routes"));
app.use("/deliveries",  require("./routes/delivery.routes"));
app.use("/transfers",   require("./routes/transfer.routes"));
app.use("/adjustments", require("./routes/adjustment.routes"));
app.use("/ledger",      require("./routes/ledger.routes"));
app.use("/dashboard",   require("./routes/dashboard.routes"));

app.get("/", (_req, res) => {
  res.json({ status: "ok", service: "inventory-backend" });
});

const server = http.createServer(app);

server.listen(process.env.PORT || 3000, () => {
  console.log(`Server running on http://localhost:${process.env.PORT || 3000}`);
});

initPgListener();
initWsGateway(server);

module.exports = server;
