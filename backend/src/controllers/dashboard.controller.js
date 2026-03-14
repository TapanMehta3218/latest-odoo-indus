const {
  getKPIs: getKPIsData,
  getLowStockProducts,
  getMovementTrends,
} = require("../services/dashboard.service");

async function getKPIs(req, res) {
  try {
    const result = await getKPIsData({
      warehouse_id: req.query.warehouse_id,
      category_id: req.query.category_id,
    });
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getLowStock(req, res) {
  try {
    const result = await getLowStockProducts({
      warehouse_id: req.query.warehouse_id,
      category_id: req.query.category_id,
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

async function getMovements(req, res) {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    const result = await getMovementTrends({
      warehouse_id: req.query.warehouse_id,
      from: req.query.from || thirtyDaysAgo.toISOString(),
      to: req.query.to || now.toISOString(),
    });
    return res.status(200).json(result);
  } catch (_error) {
    return res.status(500).json({ error: "Internal server error" });
  }
}

module.exports = {
  getKPIs,
  getLowStock,
  getMovements,
};
