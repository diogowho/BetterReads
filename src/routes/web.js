const express = require("express");
const controller = require("../controllers/webController");
const { requireLogin } = require("../middleware/webAuth");

const router = express.Router();

router.get("/", controller.home);
router.get("/livros", controller.catalog);
router.get("/livros/:id", controller.bookDetail);
router.get("/clubes", controller.clubsPage);
router.get("/clubes/:id", controller.clubDetailPage);
router.get("/estantes", requireLogin, controller.shelvesPage);
router.get("/login", controller.loginPage);
router.get("/registo", controller.registerPage);
router.get("/logout", controller.logout);

module.exports = router;
