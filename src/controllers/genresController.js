const genresService = require("../services/genresService");

// valida o campo name enviado no corpo do pedido
function validateName(name) {
  if (typeof name !== "string" || name.trim() === "") {
    return "O nome do género é obrigatório";
  }
  if (name.trim().length > 255) {
    return "O nome do género não pode exceder 255 caracteres";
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
  const genres = await genresService.listGenres();
  res.json(genres);
}

async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const genre = await genresService.getGenreById(id);
  if (!genre) return res.status(404).json({ message: "Género não encontrado" });
  res.json(genre);
}

async function create(req, res) {
  const body = req.body || {};
  const error = validateName(body.name);
  if (error) return res.status(400).json({ message: error });
  const genre = await genresService.createGenre(body.name.trim());
  res.status(201).json(genre);
}

async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  const error = validateName(body.name);
  if (error) return res.status(400).json({ message: error });
  const existing = await genresService.getGenreById(id);
  if (!existing)
    return res.status(404).json({ message: "Género não encontrado" });
  const genre = await genresService.updateGenre(id, body.name.trim());
  res.json(genre);
}

async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const existing = await genresService.getGenreById(id);
  if (!existing)
    return res.status(404).json({ message: "Género não encontrado" });
  await genresService.deleteGenre(id);
  res.status(204).send();
}

module.exports = { list, getById, create, update, remove };
