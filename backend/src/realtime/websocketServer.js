const { WebSocketServer } = require("ws");

function createWebSocketServer(httpServer, path = "/ws") {
  const wss = new WebSocketServer({ server: httpServer, path });

  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ event: "connected" }));
  });

  return wss;
}

module.exports = {
  createWebSocketServer,
};
