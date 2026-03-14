const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const {
	getAll,
	getOne,
	create,
	update,
	remove,
} = require("../controllers/product.controller");

const router = express.Router();

router.get("/", requireAuth, getAll);
router.get("/:id", requireAuth, getOne);
router.post("/", requireAuth, create);
router.patch("/:id", requireAuth, update);
router.delete("/:id", requireAuth, remove);

module.exports = router;
