const listsService = require("../services/listsService");

// converte o parâmetro de rota :id para número
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

// GET /api/lists/me
async function myLists(req, res) {
  res.json(await listsService.myLists(req.user.id));
}

// POST /api/lists
async function create(req, res) {
  const body = req.body || {};
  if (typeof body.name !== "string" || body.name.trim() === "") {
    return res.status(400).json({ message: "O nome da lista é obrigatório" });
  }
  if (body.name.trim().length > 255) {
    return res
      .status(400)
      .json({ message: "O nome da lista não pode exceder 255 caracteres" });
  }
  const list = await listsService.createList(req.user.id, body.name.trim());
  res.status(201).json(list);
}

// DELETE /api/lists/:id
async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  await listsService.deleteList(id, req.user.id);
  res.status(204).send();
}

// PUT /api/lists/:id/books
async function setBooks(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  if (
    !Array.isArray(body.bookIds) ||
    body.bookIds.some((b) => !Number.isInteger(b) || b <= 0)
  ) {
    return res
      .status(400)
      .json({ message: "bookIds deve ser um array de IDs válidos" });
  }
  const list = await listsService.setListBooks(id, req.user.id, body.bookIds);
  res.json(list);
}

module.exports = { myLists, create, remove, setBooks };
