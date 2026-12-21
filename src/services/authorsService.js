const { eq } = require("drizzle-orm");
const db = require("../db");
const { authors } = require("../db/schema");

async function listAuthors() {
  return db.select().from(authors);
}

async function getAuthorById(id) {
  const rows = await db.select().from(authors).where(eq(authors.id, id));
  return rows[0] || null;
}

async function createAuthor(name) {
  const result = await db.insert(authors).values({ name });
  const id = Number(result[0].insertId);
  return getAuthorById(id);
}

async function updateAuthor(id, name) {
  await db.update(authors).set({ name }).where(eq(authors.id, id));
  return getAuthorById(id);
}

async function deleteAuthor(id) {
  await db.delete(authors).where(eq(authors.id, id));
}

module.exports = {
  listAuthors,
  getAuthorById,
  createAuthor,
  updateAuthor,
  deleteAuthor,
};
