const express = require("express");
const controller = require("../controllers/webAdminController");
const { requireAdminPage } = require("../middleware/webAuth");

const router = express.Router();

// todas as páginas do backoffice são só para admin
router.use(requireAdminPage);

router.get("/", controller.dashboard);
router.get("/livros", controller.booksAdmin);
router.get("/livros/novo", controller.bookForm);
router.get("/livros/:id/editar", controller.bookForm);
router.get("/autores", controller.authorsAdmin);
router.get("/generos", controller.genresAdmin);
router.get("/clubes", controller.clubsAdmin);
router.get("/criticas", controller.reviewsAdmin);

module.exports = router;
