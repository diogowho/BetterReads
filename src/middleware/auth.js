const jwt = require("jsonwebtoken");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { users } = require("../db/schema");

// verifica o token Bearer do cabeçalho e carrega o utilizador para o pedido
async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Token em falta" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const rows = await db.select().from(users).where(eq(users.id, payload.id));
    const user = rows[0];
    if (!user)
      return res.status(401).json({ message: "Utilizador não encontrado" });
    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Token inválido ou expirado" });
  }
}

// só utilizadores com o role admin
function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    return res
      .status(403)
      .json({ message: "Acesso restrito a administradores" });
  }
  next();
}

module.exports = { authenticate, requireAdmin };
