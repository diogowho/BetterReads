const express = require("express");
const controller = require("../controllers/listsController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// as listas são sempre do utilizador autenticado
router.get("/me", authenticate, controller.myLists);
router.post("/", authenticate, controller.create);
router.delete("/:id", authenticate, controller.remove);
router.put("/:id/books", authenticate, controller.setBooks);

module.exports = router;
