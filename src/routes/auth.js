const express = require("express");
const controller = require("../controllers/authController");

const router = express.Router();

router.post("/register", controller.register);
router.post("/login", controller.login);
router.get("/google", controller.googleRedirect);
router.get("/google/callback", controller.googleCallback);

module.exports = router;
