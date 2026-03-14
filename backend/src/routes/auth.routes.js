const router = require("express").Router();
const {
	login,
	forgotPassword,
	resetPassword,
} = require("../controllers/auth.controller");

router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

module.exports = router;
