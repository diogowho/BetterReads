const { eq, desc } = require("drizzle-orm");
const db = require("../db");
const { reviews, users, books } = require("../db/schema");
const booksService = require("../services/booksService");
const authorsService = require("../services/authorsService");
const genresService = require("../services/genresService");
const clubsService = require("../services/clubsService");

// GET /admin painel com contagens
async function dashboard(req, res) {
  const livros = await booksService.listBooks({
    page: 1,
    limit: 1,
    sort: "newest",
  });
  const clubes = await clubsService.listClubs();
  const autores = await authorsService.listAuthors();
  const generos = await genresService.listGenres();
  const criticas = await db.query.reviews.findMany();
  res.render("admin/index", {
    title: "Backoffice",
    contagens: {
      livros: livros.total,
      clubes: clubes.length,
      autores: autores.length,
      generos: generos.length,
      criticas: criticas.length,
    },
  });
}

// GET /admin/livros tabela de livros para gestão
async function booksAdmin(req, res) {
  const result = await booksService.listBooks({
    page: 1,
    limit: 100,
    sort: "title",
  });
  res.render("admin/livros", { title: "Gerir livros", livros: result.data });
}

// GET /admin/livros/novo e /admin/livros/:id/editar formulário de livro
async function bookForm(req, res) {
  const id = req.params.id ? Number(req.params.id) : null;
  let book = null;
  if (id) {
    if (!Number.isInteger(id) || id <= 0)
      return res.status(404).render("404", { title: "Não encontrado" });
    book = await booksService.getBookById(id);
    if (!book)
      return res.status(404).render("404", { title: "Não encontrado" });
  }
  const autores = await authorsService.listAuthors();
  const generos = await genresService.listGenres();
  res.render("admin/livro-form", {
    title: book ? "Editar livro" : "Novo livro",
    book,
    autores,
    generos,
  });
}

async function authorsAdmin(req, res) {
  res.render("admin/autores", {
    title: "Gerir autores",
    autores: await authorsService.listAuthors(),
  });
}

async function genresAdmin(req, res) {
  res.render("admin/generos", {
    title: "Gerir géneros",
    generos: await genresService.listGenres(),
  });
}

async function clubsAdmin(req, res) {
  res.render("admin/clubes", {
    title: "Gerir clubes",
    clubes: await clubsService.listClubs(),
  });
}

// GET /admin/criticas moderação de críticas
async function reviewsAdmin(req, res) {
  const rows = await db
    .select({ review: reviews, user: users, book: books })
    .from(reviews)
    .leftJoin(users, eq(reviews.userId, users.id))
    .leftJoin(books, eq(reviews.bookId, books.id))
    .orderBy(desc(reviews.createdAt))
    .limit(100);
  const criticas = rows.map((r) => ({
    id: r.review.id,
    rating: r.review.rating,
    text: r.review.text,
    createdAt: r.review.createdAt,
    utilizador: r.user ? r.user.name : "?",
    livro: r.book ? r.book.title : "?",
    livroId: r.review.bookId,
  }));
  res.render("admin/criticas", { title: "Moderar críticas", criticas });
}

module.exports = {
  dashboard,
  booksAdmin,
  bookForm,
  authorsAdmin,
  genresAdmin,
  clubsAdmin,
  reviewsAdmin,
};
