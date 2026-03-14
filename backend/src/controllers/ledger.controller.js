const {
  getLedger,
  getCurrentStock,
  getStockByLocation,
} = require("../services/ledger.service");

async function getAll(req, res) {
  try {
    const result = await getLedger(req.query);
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getStock(req, res) {
  try {
    const { product_id, location_id } = req.query;
    if (!product_id || !location_id) {
      return res.status(400).json({ error: "product_id and location_id are required" });
    }

    const result = await getCurrentStock({ product_id, location_id });
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getByLocation(req, res) {
  try {
    const result = await getStockByLocation(Number(req.params.locationId));
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

module.exports = {
  getAll,
  getStock,
  getByLocation,
};
