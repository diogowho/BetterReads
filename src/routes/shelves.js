const express = require("express");
const controller = require("../controllers/shelvesController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// a estante é sempre do utilizador autenticado
router.get("/me", authenticate, controller.myShelves);
router.put("/:bookId", authenticate, controller.setShelf);
router.delete("/:bookId", authenticate, controller.removeShelf);

module.exports = router;
