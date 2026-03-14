const { WebSocketServer } = require("ws");
const url = require("url");
const { verifyJWT } = require("../services/auth.service");
const { stockEvents } = require("./pg-listener");

function initWsGateway(httpServer) {
  const wss = new WebSocketServer({ server: httpServer });
  const clients = new Set();

  wss.on("connection", (ws, req) => {
    const query = url.parse(req.url, true).query;
    const decoded = verifyJWT(query.token);
    if (!decoded) {
      ws.close(4001, "Unauthorized");
      return;
    }

    ws.userId = decoded.userId;
    ws.role = decoded.role;
    clients.add(ws);
    console.log(`WS client connected: userId=${decoded.userId}`);

    ws.on("close", () => {
      clients.delete(ws);
      console.log(`WS client disconnected: userId=${decoded.userId}`);
    });

    ws.on("error", (err) => console.error("WS error:", err));
  });

  stockEvents.on("stock_changed", (payload) => {
    const message = JSON.stringify({
      event: "stock.changed",
      ...payload,
      occurred_at: new Date().toISOString(),
    });

    for (const client of clients) {
      if (client.readyState === 1) {
        client.send(message);
      }
    }
  });

  console.log("WebSocket gateway initialized");
}

module.exports = { initWsGateway };
