const { eq, and, desc, sql } = require("drizzle-orm");
const db = require("../db");
const { reviews, books, users } = require("../db/schema");

// formato da API, sem dados sensíveis do utilizador
function toReviewDto(review) {
  return {
    id: review.id,
    bookId: review.bookId,
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt,
    user: review.user ? { id: review.user.id, name: review.user.name } : null,
    book: review.book ? { id: review.book.id, title: review.book.title } : null,
  };
}

async function findReview(id) {
  const rows = await db
    .select({ review: reviews, user: users })
    .from(reviews)
    .leftJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.id, id));
  return rows.length > 0 ? { ...rows[0].review, user: rows[0].user } : null;
}

// lista de críticas de um livro
async function listForBook(bookId) {
  const book = await db.query.books.findFirst({ where: eq(books.id, bookId) });
  if (!book) {
    const err = new Error("Livro não encontrado");
    err.status = 404;
    throw err;
  }
  const rows = await db
    .select({ review: reviews, user: users })
    .from(reviews)
    .leftJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.bookId, bookId))
    .orderBy(desc(reviews.createdAt));
  return rows.map((r) => toReviewDto({ ...r.review, user: r.user }));
}

async function myReviews(userId) {
  const rows = await db
    .select({ review: reviews, book: books })
    .from(reviews)
    .leftJoin(books, eq(reviews.bookId, books.id))
    .where(eq(reviews.userId, userId))
    .orderBy(desc(reviews.createdAt));
  return rows.map((r) => toReviewDto({ ...r.review, book: r.book }));
}

async function createReview(userId, bookId, rating, text) {
  const book = await db.query.books.findFirst({ where: eq(books.id, bookId) });
  if (!book) {
    const err = new Error("Livro não encontrado");
    err.status = 404;
    throw err;
  }
  const existing = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.userId, userId), eq(reviews.bookId, bookId)));
  if (existing.length > 0) {
    const err = new Error("Já escreveste uma crítica para este livro");
    err.status = 409;
    throw err;
  }
  const result = await db
    .insert(reviews)
    .values({ userId, bookId, rating, text: text ?? null });
  const id = Number(result[0].insertId);
  return toReviewDto(await findReview(id));
}

// só o dono da crítica ou um admin a podem editar
async function updateReview(id, userId, isAdmin, data) {
  const review = await findReview(id);
  if (!review) {
    const err = new Error("Crítica não encontrada");
    err.status = 404;
    throw err;
  }
  if (review.userId !== userId && !isAdmin) {
    const err = new Error("Só podes editar as tuas críticas");
    err.status = 403;
    throw err;
  }
  const fields = {};
  if (data.rating !== undefined) fields.rating = data.rating;
  if (data.text !== undefined) fields.text = data.text;
  if (Object.keys(fields).length > 0) {
    await db.update(reviews).set(fields).where(eq(reviews.id, id));
  }
  return toReviewDto(await findReview(id));
}

async function deleteReview(id, userId, isAdmin) {
  const review = await findReview(id);
  if (!review) {
    const err = new Error("Crítica não encontrada");
    err.status = 404;
    throw err;
  }
  if (review.userId !== userId && !isAdmin) {
    const err = new Error("Só podes apagar as tuas críticas");
    err.status = 403;
    throw err;
  }
  await db.delete(reviews).where(eq(reviews.id, id));
}

// classificação média de um livro
async function getBookRating(bookId) {
  const book = await db.query.books.findFirst({ where: eq(books.id, bookId) });
  if (!book) {
    const err = new Error("Livro não encontrado");
    err.status = 404;
    throw err;
  }
  const rows = await db
    .select({ avg: sql`avg(${reviews.rating})`, total: sql`count(*)` })
    .from(reviews)
    .where(eq(reviews.bookId, bookId));
  const total = Number(rows[0].total);
  const average =
    total > 0 ? Math.round(Number(rows[0].avg) * 100) / 100 : null;
  return { bookId, average, total };
}

module.exports = {
  listForBook,
  myReviews,
  createReview,
  updateReview,
  deleteReview,
  getBookRating,
};
