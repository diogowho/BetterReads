const jwt = require("jsonwebtoken");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { users } = require("../db/schema");

// carrega o utilizador do cookie com o JWT para todas as páginas
async function loadUser(req, res, next) {
  res.locals.user = null;
  const token = req.cookies ? req.cookies.token : null;
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const rows = await db
        .select()
        .from(users)
        .where(eq(users.id, payload.id));
      if (rows[0]) {
        res.locals.user = {
          id: rows[0].id,
          name: rows[0].name,
          role: rows[0].role,
        };
      }
    } catch (err) {
      // token inválido ou expirado, segue como anónimo
    }
  }
  next();
}

// páginas que precisam de login redirecionam para /login
function requireLogin(req, res, next) {
  if (!res.locals.user) return res.redirect("/login");
  next();
}

// páginas de backoffice só para admin
function requireAdminPage(req, res, next) {
  if (!res.locals.user || res.locals.user.role !== "admin")
    return res.redirect("/");
  next();
}

module.exports = { loadUser, requireLogin, requireAdminPage };
