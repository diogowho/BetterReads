const authorsService = require("../services/authorsService");

// valida o campo name enviado no corpo do pedido
function validateName(name) {
  if (typeof name !== "string" || name.trim() === "") {
    return "O nome do autor é obrigatório";
  }
  if (name.trim().length > 255) {
    return "O nome do autor não pode exceder 255 caracteres";
  }
  return null;
}

// converte o parâmetro de rota :id para número
function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

async function list(req, res) {
  const authors = await authorsService.listAuthors();
  res.json(authors);
}

async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const author = await authorsService.getAuthorById(id);
  if (!author) return res.status(404).json({ message: "Autor não encontrado" });
  res.json(author);
}

async function create(req, res) {
  const body = req.body || {};
  const error = validateName(body.name);
  if (error) return res.status(400).json({ message: error });
  const author = await authorsService.createAuthor(body.name.trim());
  res.status(201).json(author);
}

async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  const error = validateName(body.name);
  if (error) return res.status(400).json({ message: error });
  const existing = await authorsService.getAuthorById(id);
  if (!existing)
    return res.status(404).json({ message: "Autor não encontrado" });
  const author = await authorsService.updateAuthor(id, body.name.trim());
  res.json(author);
}

async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const existing = await authorsService.getAuthorById(id);
  if (!existing)
    return res.status(404).json({ message: "Autor não encontrado" });
  await authorsService.deleteAuthor(id);
  res.status(204).send();
}

module.exports = { list, getById, create, update, remove };
