const { Client } = require("pg");

async function startPgListener(config, channel = "stock_events", onMessage = () => {}) {
  const client = new Client(config);
  await client.connect();
  await client.query(`LISTEN ${channel}`);

  client.on("notification", (msg) => {
    if (msg.channel === channel) {
      onMessage(msg.payload);
    }
  });

  return client;
}

module.exports = {
  startPgListener,
};
