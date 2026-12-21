const reviewsService = require("../services/reviewsService");

// converte o parâmetro de rota :id para número
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function validateRating(rating) {
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return "A classificação deve ser um inteiro entre 1 e 5";
  }
  return null;
}

// GET /api/books/:id/reviews
async function listForBook(req, res) {
  const bookId = parseId(req.params.id);
  if (!bookId) return res.status(400).json({ message: "ID inválido" });
  res.json(await reviewsService.listForBook(bookId));
}

// GET /api/books/:id/rating
async function bookRating(req, res) {
  const bookId = parseId(req.params.id);
  if (!bookId) return res.status(400).json({ message: "ID inválido" });
  res.json(await reviewsService.getBookRating(bookId));
}

// GET /api/reviews/me
async function myReviews(req, res) {
  res.json(await reviewsService.myReviews(req.user.id));
}

// POST /api/reviews
async function create(req, res) {
  const body = req.body || {};
  const bookId = Number(body.bookId);
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return res.status(400).json({ message: "bookId inválido" });
  }
  const error = validateRating(body.rating);
  if (error) return res.status(400).json({ message: error });
  if (body.text !== undefined && typeof body.text !== "string") {
    return res
      .status(400)
      .json({ message: "O texto da crítica deve ser uma string" });
  }
  const review = await reviewsService.createReview(
    req.user.id,
    bookId,
    body.rating,
    body.text,
  );
  res.status(201).json(review);
}

// PUT /api/reviews/:id
async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  if (body.rating !== undefined) {
    const error = validateRating(body.rating);
    if (error) return res.status(400).json({ message: error });
  }
  if (body.text !== undefined && typeof body.text !== "string") {
    return res
      .status(400)
      .json({ message: "O texto da crítica deve ser uma string" });
  }
  const review = await reviewsService.updateReview(
    id,
    req.user.id,
    req.user.role === "admin",
    body,
  );
  res.json(review);
}

// DELETE /api/reviews/:id
async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  await reviewsService.deleteReview(id, req.user.id, req.user.role === "admin");
  res.status(204).send();
}

module.exports = { listForBook, bookRating, myReviews, create, update, remove };
