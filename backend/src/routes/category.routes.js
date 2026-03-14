const express = require("express");
const { requireAuth } = require("../middleware/auth.middleware");
const {
	getAll,
	create,
	update,
	remove,
} = require("../controllers/category.controller");

const router = express.Router();

router.get("/", requireAuth, getAll);
router.post("/", requireAuth, create);
router.patch("/:id", requireAuth, update);
router.delete("/:id", requireAuth, remove);

module.exports = router;
