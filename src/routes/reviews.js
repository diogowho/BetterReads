const express = require("express");
const controller = require("../controllers/reviewsController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// escrever, editar e apagar críticas precisa de autenticação
router.get("/me", authenticate, controller.myReviews);
router.post("/", authenticate, controller.create);
router.put("/:id", authenticate, controller.update);
router.delete("/:id", authenticate, controller.remove);

module.exports = router;
