const { eq, and, desc } = require("drizzle-orm");
const db = require("../db");
const { shelves, books } = require("../db/schema");

const SHELF_STATUSES = ["quero_ler", "a_ler", "lido"];

async function findShelfWithBook(query, id) {
  const rows = await query
    .select({ shelf: shelves, book: books })
    .from(shelves)
    .leftJoin(books, eq(shelves.bookId, books.id))
    .where(eq(shelves.id, id));
  return rows.length > 0 ? { ...rows[0].shelf, book: rows[0].book } : null;
}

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
    return findShelfWithBook(db, existing[0].id);
  }
  const result = await db.insert(shelves).values({ userId, bookId, status });
  return findShelfWithBook(db, Number(result[0].insertId));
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
  const rows = await db
    .select({ shelf: shelves, book: books })
    .from(shelves)
    .leftJoin(books, eq(shelves.bookId, books.id))
    .where(
      status
        ? and(eq(shelves.userId, userId), eq(shelves.status, status))
        : eq(shelves.userId, userId),
    )
    .orderBy(desc(shelves.updatedAt));
  return rows.map((r) => ({
    status: r.shelf.status,
    updatedAt: r.shelf.updatedAt,
    book: r.book,
  }));
}

module.exports = { SHELF_STATUSES, setShelf, removeShelf, myShelves };
