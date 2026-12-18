const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const { eq } = require('drizzle-orm')
const db = require('../db')
const { users } = require('../db/schema')

const SALT_ROUNDS = 10

async function getUserById(id) {
  const rows = await db.select().from(users).where(eq(users.id, id))
  return rows[0] || null
}

// devolve o utilizador sem a hash da palavra-passe
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role }
}

// cria um utilizador novo com a palavra-passe guardada com hash
async function register(name, email, password) {
  const existing = await db.select().from(users).where(eq(users.email, email))
  if (existing.length > 0) {
    const err = new Error('Email já está registado')
    err.status = 409
    throw err
  }
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)
  const result = await db.insert(users).values({ name, email, passwordHash })
  const id = Number(result[0].insertId)
  const user = await getUserById(id)
  return publicUser(user)
}

// verifica as credenciais e devolve um token JWT válido por 7 dias
async function login(email, password) {
  const rows = await db.select().from(users).where(eq(users.email, email))
  const user = rows[0]
  if (!user) {
    const err = new Error('Credenciais inválidas')
    err.status = 401
    throw err
  }
  const ok = await bcrypt.compare(password, user.passwordHash)
  if (!ok) {
    const err = new Error('Credenciais inválidas')
    err.status = 401
    throw err
  }
  const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' })
  return { token, user: publicUser(user) }
}

module.exports = { register, login }
