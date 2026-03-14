const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const {
	getAll,
	getStock,
	getByLocation,
} = require("../controllers/ledger.controller");

const router = express.Router();

router.get("/", requireAuth, getAll);
router.get("/stock", requireAuth, getStock);
router.get("/location/:locationId", requireAuth, getByLocation);

module.exports = router;
