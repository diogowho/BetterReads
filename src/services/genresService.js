const { eq } = require('drizzle-orm')
const db = require('../db')
const { genres } = require('../db/schema')

async function listGenres() {
  return db.select().from(genres)
}

async function getGenreById(id) {
  const rows = await db.select().from(genres).where(eq(genres.id, id))
  return rows[0] || null
}

// devolve erro 409 se já existir um género com o mesmo nome
async function checkDuplicateName(name, ignoreId) {
  const rows = await db.select().from(genres).where(eq(genres.name, name))
  const duplicate = rows.find((g) => g.id !== ignoreId)
  if (duplicate) {
    const err = new Error('Género já existe')
    err.status = 409
    throw err
  }
}

async function createGenre(name) {
  await checkDuplicateName(name, null)
  const result = await db.insert(genres).values({ name })
  const id = Number(result[0].insertId)
  return getGenreById(id)
}

async function updateGenre(id, name) {
  await checkDuplicateName(name, id)
  await db.update(genres).set({ name }).where(eq(genres.id, id))
  return getGenreById(id)
}

async function deleteGenre(id) {
  await db.delete(genres).where(eq(genres.id, id))
}

module.exports = { listGenres, getGenreById, createGenre, updateGenre, deleteGenre }
