const booksService = require("../services/booksService");
const openLibraryService = require("../services/openLibraryService");

// converte o parâmetro de rota :id para número
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// valida os campos do livro presentes no pedido
function validateFields(body) {
  if (
    body.title !== undefined &&
    (typeof body.title !== "string" || body.title.trim() === "")
  ) {
    return "O título é obrigatório";
  }
  if (body.title !== undefined && body.title.trim().length > 255) {
    return "O título não pode exceder 255 caracteres";
  }
  if (
    body.isbn !== undefined &&
    (typeof body.isbn !== "string" ||
      !/^[0-9Xx-]+$/.test(body.isbn.trim()) ||
      body.isbn.trim().length > 20)
  ) {
    return "ISBN inválido";
  }
  if (
    body.publicationYear !== undefined &&
    (!Number.isInteger(body.publicationYear) ||
      body.publicationYear < 1000 ||
      body.publicationYear > 2100)
  ) {
    return "Ano de publicação inválido";
  }
  if (
    body.pages !== undefined &&
    (!Number.isInteger(body.pages) || body.pages <= 0)
  ) {
    return "O número de páginas deve ser um inteiro positivo";
  }
  if (
    body.coverUrl !== undefined &&
    (typeof body.coverUrl !== "string" ||
      body.coverUrl.length > 500 ||
      (body.coverUrl !== "" && !/^(https?:\/\/|\/)/.test(body.coverUrl)))
  ) {
    return "URL da capa inválido";
  }
  const validIds = (ids) =>
    Array.isArray(ids) && ids.every((id) => Number.isInteger(id) && id > 0);
  if (body.authorIds !== undefined && !validIds(body.authorIds)) {
    return "authorIds deve ser um array de IDs válidos";
  }
  if (body.genreIds !== undefined && !validIds(body.genreIds)) {
    return "genreIds deve ser um array de IDs válidos";
  }
  return null;
}

// GET /api/books com paginação, filtros e ordenação via query params
async function list(req, res) {
  const q = req.query;
  const page = Math.max(1, Number.parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(q.limit, 10) || 10));
  const sort = ["title", "year", "rating", "newest"].includes(q.sort)
    ? q.sort
    : "newest";
  const genreId = q.genreId !== undefined ? Number(q.genreId) : undefined;
  const authorId = q.authorId !== undefined ? Number(q.authorId) : undefined;
  const minRating = q.minRating !== undefined ? Number(q.minRating) : undefined;
  if (genreId !== undefined && (!Number.isInteger(genreId) || genreId <= 0)) {
    return res.status(400).json({ message: "genreId inválido" });
  }
  if (
    authorId !== undefined &&
    (!Number.isInteger(authorId) || authorId <= 0)
  ) {
    return res.status(400).json({ message: "authorId inválido" });
  }
  if (
    minRating !== undefined &&
    (!Number.isFinite(minRating) || minRating < 1 || minRating > 5)
  ) {
    return res
      .status(400)
      .json({ message: "minRating deve estar entre 1 e 5" });
  }
  const result = await booksService.listBooks({
    page,
    limit,
    q: typeof q.q === "string" ? q.q.trim() : undefined,
    genreId,
    authorId,
    minRating,
    sort,
  });
  res.json(result);
}

// GET /api/books/search?q=... procura na Open Library
async function search(req, res) {
  const q = (req.query.q || "").toString().trim();
  if (!q)
    return res.status(400).json({ message: "O parâmetro q é obrigatório" });
  res.json(await openLibraryService.searchBooks(q));
}

// POST /api/books/import importa um livro da Open Library pelo ISBN (apenas admin)
async function importBook(req, res) {
  const body = req.body || {};
  if (
    typeof body.isbn !== "string" ||
    !/^[0-9Xx-]+$/.test(body.isbn.trim()) ||
    body.isbn.trim().length > 20
  ) {
    return res.status(400).json({ message: "ISBN inválido" });
  }
  const error = validateFields(body);
  if (error) return res.status(400).json({ message: error });
  const isbn = body.isbn.trim().replace(/[-\s]/g, "");
  const book = await booksService.importBook(isbn, body.genreIds || []);
  res.status(201).json(book);
}

async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const book = await booksService.getBookById(id);
  if (!book) return res.status(404).json({ message: "Livro não encontrado" });
  res.json(book);
}

async function create(req, res) {
  const body = req.body || {};
  if (typeof body.title !== "string" || body.title.trim() === "") {
    return res.status(400).json({ message: "O título é obrigatório" });
  }
  if (typeof body.isbn !== "string" || body.isbn.trim() === "") {
    return res.status(400).json({ message: "O ISBN é obrigatório" });
  }
  if (!Array.isArray(body.authorIds) || body.authorIds.length === 0) {
    return res
      .status(400)
      .json({ message: "authorIds é obrigatório e não pode ser vazio" });
  }
  const error = validateFields(body);
  if (error) return res.status(400).json({ message: error });
  const book = await booksService.createBook({
    title: body.title.trim(),
    isbn: body.isbn.trim(),
    publicationYear: body.publicationYear,
    pages: body.pages,
    synopsis: body.synopsis,
    coverUrl: body.coverUrl,
    authorIds: body.authorIds,
    genreIds: body.genreIds || [],
  });
  res.status(201).json(book);
}

async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const existing = await booksService.getBookById(id);
  if (!existing)
    return res.status(404).json({ message: "Livro não encontrado" });
  const body = req.body || {};
  const error = validateFields(body);
  if (error) return res.status(400).json({ message: error });
  const book = await booksService.updateBook(id, body);
  res.json(book);
}

async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const existing = await booksService.getBookById(id);
  if (!existing)
    return res.status(404).json({ message: "Livro não encontrado" });
  await booksService.deleteBook(id);
  res.status(204).send();
}

module.exports = { list, search, importBook, getById, create, update, remove };
