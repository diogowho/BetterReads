const authService = require("../services/authService");

// valida email e password comuns ao register e ao login
function validateCredentials(body) {
  if (typeof body.email !== "string" || !body.email.includes("@")) {
    return "Email inválido";
  }
  if (typeof body.password !== "string" || body.password.length < 6) {
    return "A palavra-passe deve ter pelo menos 6 caracteres";
  }
  return null;
}

async function register(req, res) {
  const body = req.body || {};
  if (typeof body.name !== "string" || body.name.trim() === "") {
    return res.status(400).json({ message: "O nome é obrigatório" });
  }
  const error = validateCredentials(body);
  if (error) return res.status(400).json({ message: error });
  const user = await authService.register(
    body.name.trim(),
    body.email.trim().toLowerCase(),
    body.password,
  );
  res.status(201).json(user);
}

async function login(req, res) {
  const body = req.body || {};
  const error = validateCredentials(body);
  if (error) return res.status(400).json({ message: error });
  const result = await authService.login(
    body.email.trim().toLowerCase(),
    body.password,
  );
  res.json(result);
}

// GET /api/auth/google redireciona para o OAuth da Google
function googleRedirect(req, res) {
  res.redirect(authService.googleAuthUrl());
}

// GET /api/auth/google/callback?code=...
async function googleCallback(req, res) {
  const code = req.query.code;
  if (typeof code !== "string" || code === "") {
    return res.status(400).json({ message: "O parâmetro code é obrigatório" });
  }
  res.json(await authService.googleLogin(code));
}

module.exports = { register, login, googleRedirect, googleCallback };
