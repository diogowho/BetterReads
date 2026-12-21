const shelvesService = require("../services/shelvesService");

// converte o parâmetro de rota :bookId para número
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// PUT /api/shelves/:bookId
async function setShelf(req, res) {
  const bookId = parseId(req.params.bookId);
  if (!bookId) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  if (!shelvesService.SHELF_STATUSES.includes(body.status)) {
    return res
      .status(400)
      .json({ message: "status deve ser quero_ler, a_ler ou lido" });
  }
  const shelf = await shelvesService.setShelf(req.user.id, bookId, body.status);
  res.json(shelf);
}

// DELETE /api/shelves/:bookId
async function removeShelf(req, res) {
  const bookId = parseId(req.params.bookId);
  if (!bookId) return res.status(400).json({ message: "ID inválido" });
  await shelvesService.removeShelf(req.user.id, bookId);
  res.status(204).send();
}

// GET /api/shelves/me?status=lido
async function myShelves(req, res) {
  const status = req.query.status;
  if (status !== undefined && !shelvesService.SHELF_STATUSES.includes(status)) {
    return res
      .status(400)
      .json({ message: "status deve ser quero_ler, a_ler ou lido" });
  }
  res.json(await shelvesService.myShelves(req.user.id, status));
}

module.exports = { setShelf, removeShelf, myShelves };
