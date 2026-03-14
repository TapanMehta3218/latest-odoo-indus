const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const {
	getKPIs,
	getLowStock,
	getMovements,
} = require("../controllers/dashboard.controller");

const router = express.Router();

router.get("/kpis", requireAuth, getKPIs);
router.get("/low-stock", requireAuth, getLowStock);
router.get("/movements", requireAuth, getMovements);

module.exports = router;
