const express = require("express");
const controller = require("../controllers/clubsController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// leitura é pública
router.get("/", controller.list);
router.get("/:id", controller.getById);
router.get("/:id/messages", authenticate, controller.messages);

// criar, entrar, sair e agendar precisam de autenticação
router.post("/", authenticate, controller.create);
router.put("/:id", authenticate, controller.update);
router.delete("/:id", authenticate, controller.remove);
router.post("/:id/join", authenticate, controller.join);
router.post("/:id/leave", authenticate, controller.leave);
router.put("/:id/book", authenticate, controller.setBook);
router.post("/:id/sessions", authenticate, controller.addSession);
router.delete(
  "/:id/sessions/:sessionId",
  authenticate,
  controller.removeSession,
);

module.exports = router;
