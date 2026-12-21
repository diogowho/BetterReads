const { eq, and } = require("drizzle-orm");
const db = require("../db");
const { shelves, books } = require("../db/schema");

const SHELF_STATUSES = ["quero_ler", "a_ler", "lido"];

async function ensureBook(bookId) {
  const book = await db.query.books.findFirst({ where: eq(books.id, bookId) });
  if (!book) {
    const err = new Error("Livro não encontrado");
    err.status = 404;
    throw err;
  }
}

// upsert: cria a entrada ou muda o estado do livro na estante do utilizador
async function setShelf(userId, bookId, status) {
  await ensureBook(bookId);
  const existing = await db
    .select()
    .from(shelves)
    .where(and(eq(shelves.userId, userId), eq(shelves.bookId, bookId)));
  if (existing.length > 0) {
    await db
      .update(shelves)
      .set({ status })
      .where(eq(shelves.id, existing[0].id));
    return db.query.shelves.findFirst({
      where: eq(shelves.id, existing[0].id),
      with: { book: true },
    });
  }
  const result = await db.insert(shelves).values({ userId, bookId, status });
  return db.query.shelves.findFirst({
    where: eq(shelves.id, Number(result[0].insertId)),
    with: { book: true },
  });
}

async function removeShelf(userId, bookId) {
  const existing = await db
    .select()
    .from(shelves)
    .where(and(eq(shelves.userId, userId), eq(shelves.bookId, bookId)));
  if (existing.length === 0) {
    const err = new Error("O livro não está na tua estante");
    err.status = 404;
    throw err;
  }
  await db.delete(shelves).where(eq(shelves.id, existing[0].id));
}

async function myShelves(userId, status) {
  const rows = await db.query.shelves.findMany({
    where: status
      ? and(eq(shelves.userId, userId), eq(shelves.status, status))
      : eq(shelves.userId, userId),
    with: { book: true },
    orderBy: (s, { desc }) => [desc(s.updatedAt)],
  });
  return rows.map((s) => ({
    status: s.status,
    updatedAt: s.updatedAt,
    book: s.book,
  }));
}

module.exports = { SHELF_STATUSES, setShelf, removeShelf, myShelves };
