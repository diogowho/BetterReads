const booksService = require("../services/booksService");
const genresService = require("../services/genresService");
const reviewsService = require("../services/reviewsService");
const shelvesService = require("../services/shelvesService");
const listsService = require("../services/listsService");
const clubsService = require("../services/clubsService");

// GET / página inicial com os livros mais recentes
async function home(req, res) {
  const recentes = await booksService.listBooks({
    page: 1,
    limit: 8,
    sort: "newest",
  });
  res.render("home", { title: "Início", livros: recentes.data });
}

// GET /livros catálogo com pesquisa, filtro por género, ordenação e paginação
async function catalog(req, res) {
  const q = req.query;
  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);
  const genreId = q.genreId ? Number(q.genreId) : undefined;
  const sort = ["title", "year", "rating", "newest"].includes(q.sort)
    ? q.sort
    : "newest";
  const result = await booksService.listBooks({
    page,
    limit: 12,
    q: typeof q.q === "string" && q.q.trim() !== "" ? q.q.trim() : undefined,
    genreId,
    sort,
  });
  const genres = await genresService.listGenres();
  res.render("livros", {
    title: "Livros",
    ...result,
    genres,
    q: typeof q.q === "string" ? q.q : "",
    genreId: genreId || "",
    sort,
  });
}

// GET /livros/:id detalhe do livro com críticas e estado na estante do utilizador
async function bookDetail(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0)
    return res.status(404).render("404", { title: "Não encontrado" });
  const book = await booksService.getBookById(id);
  if (!book) return res.status(404).render("404", { title: "Não encontrado" });
  const criticas = await reviewsService.listForBook(id);
  let naEstante = null;
  let listas = [];
  if (res.locals.user) {
    const shelves = await shelvesService.myShelves(res.locals.user.id);
    const entry = shelves.find((s) => s.book.id === id);
    naEstante = entry ? entry.status : null;
    listas = await listsService.myLists(res.locals.user.id);
  }
  res.render("livro", { title: book.title, book, criticas, naEstante, listas });
}

// GET /estantes página pessoal com as três estantes e as listas
async function shelvesPage(req, res) {
  const shelves = await shelvesService.myShelves(res.locals.user.id);
  const lists = await listsService.myLists(res.locals.user.id);
  const porEstado = { quero_ler: [], a_ler: [], lido: [] };
  shelves.forEach((s) => porEstado[s.status].push(s.book));
  res.render("estantes", { title: "A minha estante", porEstado, lists });
}

// GET /clubes lista pública de clubes
async function clubsPage(req, res) {
  const result = await clubsService.listClubs({ page: 1, limit: 100 });
  res.render("clubes", { title: "Clubes", clubes: result.data });
}

// GET /clubes/:id detalhe do clube com chat para membros
async function clubDetailPage(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0)
    return res.status(404).render("404", { title: "Não encontrado" });
  let club;
  try {
    club = await clubsService.getClubById(id);
  } catch (err) {
    if (err.status === 404)
      return res.status(404).render("404", { title: "Não encontrado" });
    throw err;
  }
  const user = res.locals.user;
  const isMember = !!user && club.members.some((m) => m.id === user.id);
  const canManage =
    !!user && (club.owner.id === user.id || user.role === "admin");
  let mensagens = [];
  if (isMember) mensagens = await clubsService.getMessages(id, user.id);
  const livros = (
    await booksService.listBooks({ page: 1, limit: 200, sort: "title" })
  ).data;
  res.render("clube", {
    title: club.name,
    club,
    isMember,
    canManage,
    mensagens,
    livros,
  });
}

function loginPage(req, res) {
  if (res.locals.user) return res.redirect("/");
  res.render("login", { title: "Entrar", erro: null });
}

function registerPage(req, res) {
  if (res.locals.user) return res.redirect("/");
  res.render("registo", { title: "Criar conta", erro: null });
}

function logout(req, res) {
  res.clearCookie("token");
  res.redirect("/");
}

module.exports = {
  home,
  catalog,
  bookDetail,
  shelvesPage,
  clubsPage,
  clubDetailPage,
  loginPage,
  registerPage,
  logout,
};
