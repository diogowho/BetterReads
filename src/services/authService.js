const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { eq } = require("drizzle-orm");
const db = require("../db");
const { users } = require("../db/schema");

const SALT_ROUNDS = 10;

async function getUserById(id) {
  const rows = await db.select().from(users).where(eq(users.id, id));
  return rows[0] || null;
}

// devolve o utilizador sem a hash da palavra-passe
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

// cria um utilizador novo com a palavra-passe guardada com hash
async function register(name, email, password) {
  const existing = await db.select().from(users).where(eq(users.email, email));
  if (existing.length > 0) {
    const err = new Error("Email já está registado");
    err.status = 409;
    throw err;
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await db.insert(users).values({ name, email, passwordHash });
  const id = Number(result[0].insertId);
  const user = await getUserById(id);
  return publicUser(user);
}

// verifica as credenciais e devolve um token JWT válido por 7 dias
async function login(email, password) {
  const rows = await db.select().from(users).where(eq(users.email, email));
  const user = rows[0];
  // contas só com Google não têm hash de palavra-passe
  if (!user || !user.passwordHash) {
    const err = new Error("Credenciais inválidas");
    err.status = 401;
    throw err;
  }
  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const err = new Error("Credenciais inválidas");
    err.status = 401;
    throw err;
  }
  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
  return { token, user: publicUser(user) };
}

// URL do ecrã de consentimento da Google
function googleAuthUrl() {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: process.env.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "consent",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

// troca o code da Google pelos dados do utilizador e devolve o nosso JWT
// procura por googleId, liga por email se a conta já existir, senão cria uma nova
async function googleLogin(code) {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: process.env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    const err = new Error("Código do Google inválido ou expirado");
    err.status = 400;
    throw err;
  }
  const tokens = await tokenRes.json();

  const infoRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    },
  );
  if (!infoRes.ok) {
    const err = new Error("Erro ao obter os dados da conta Google");
    err.status = 502;
    throw err;
  }
  const info = await infoRes.json();
  const email = info.email.toLowerCase();

  let rows = await db.select().from(users).where(eq(users.googleId, info.sub));
  let user = rows[0];
  if (!user) {
    rows = await db.select().from(users).where(eq(users.email, email));
    user = rows[0];
    if (user) {
      await db
        .update(users)
        .set({ googleId: info.sub })
        .where(eq(users.id, user.id));
    } else {
      const result = await db
        .insert(users)
        .values({ name: info.name || email, email, googleId: info.sub });
      user = await getUserById(Number(result[0].insertId));
    }
  }

  const token = jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
  return { token, user: publicUser(user) };
}

module.exports = { register, login, googleAuthUrl, googleLogin };
