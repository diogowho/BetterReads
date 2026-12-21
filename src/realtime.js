const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { eq, and } = require("drizzle-orm");
const db = require("./db");
const { users, clubMembers } = require("./db/schema");
const clubsService = require("./services/clubsService");

// ata o Socket.IO ao servidor HTTP e trata do chat dos clubes
function initSocket(server) {
  const io = new Server(server);

  // autenticação JWT no handshake da ligação WebSocket
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error("Token em falta"));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, payload.id));
      const user = rows[0];
      if (!user) return next(new Error("Utilizador não encontrado"));
      socket.data.user = { id: user.id, name: user.name, role: user.role };
      next();
    } catch (err) {
      next(new Error("Token inválido ou expirado"));
    }
  });

  io.on("connection", (socket) => {
    const user = socket.data.user;

    socket.on("join", async (clubId, ack) => {
      const member = await db
        .select()
        .from(clubMembers)
        .where(
          and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, user.id)),
        );
      if (member.length === 0) {
        if (typeof ack === "function")
          ack({ error: "Não és membro deste clube" });
        return;
      }
      await socket.join(`club:${clubId}`);
      if (typeof ack === "function") ack({ ok: true });
    });

    socket.on("message", async (data, ack) => {
      try {
        const text = typeof data?.text === "string" ? data.text.trim() : "";
        if (!text) {
          if (typeof ack === "function")
            ack({ error: "A mensagem não pode ser vazia" });
          return;
        }
        const message = await clubsService.addMessage(
          data.clubId,
          user.id,
          text,
        );
        io.to(`club:${data.clubId}`).emit("message", message);
        if (typeof ack === "function") ack({ ok: true, message });
      } catch (err) {
        if (typeof ack === "function") ack({ error: err.message });
      }
    });
  });

  return io;
}

module.exports = { initSocket };
