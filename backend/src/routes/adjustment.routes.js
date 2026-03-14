const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const {
	getAll,
	getOne,
	create,
	addItem,
	removeItem,
	updateStatus,
	validate,
} = require("../controllers/adjustment.controller");

const router = express.Router();

router.get("/", requireAuth, getAll);
router.post("/", requireAuth, create);
router.get("/:id", requireAuth, getOne);
router.post("/:id/items", requireAuth, addItem);
router.delete("/:id/items/:itemId", requireAuth, removeItem);
router.patch("/:id/status", requireAuth, updateStatus);
router.post("/:id/validate", requireAuth, validate);

module.exports = router;
