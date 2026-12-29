const clubsService = require("../services/clubsService");

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}

function isAdmin(req) {
  return req.user.role === "admin";
}

// GET /api/clubs?page=&limit=
async function list(req, res) {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(req.query.limit, 10) || 20),
  );
  res.json(await clubsService.listClubs({ page, limit }));
}

// GET /api/clubs/:id
async function getById(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  res.json(await clubsService.getClubById(id));
}

// POST /api/clubs
async function create(req, res) {
  const body = req.body || {};
  if (typeof body.name !== "string" || body.name.trim() === "") {
    return res.status(400).json({ message: "O nome do clube é obrigatório" });
  }
  if (body.description !== undefined && typeof body.description !== "string") {
    return res.status(400).json({ message: "A descrição deve ser uma string" });
  }
  const club = await clubsService.createClub(
    req.user.id,
    body.name.trim(),
    body.description,
  );
  res.status(201).json(club);
}

// PUT /api/clubs/:id
async function update(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  if (
    body.name !== undefined &&
    (typeof body.name !== "string" || body.name.trim() === "")
  ) {
    return res.status(400).json({ message: "O nome do clube é obrigatório" });
  }
  if (body.currentBookId !== undefined && body.currentBookId !== null) {
    const bookId = Number(body.currentBookId);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return res.status(400).json({ message: "currentBookId inválido" });
    }
    body.currentBookId = bookId;
  }
  const club = await clubsService.updateClub(
    id,
    req.user.id,
    isAdmin(req),
    body,
  );
  res.json(club);
}

// DELETE /api/clubs/:id
async function remove(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  await clubsService.deleteClub(id, req.user.id, isAdmin(req));
  res.status(204).send();
}

// POST /api/clubs/:id/join
async function join(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  res.json(await clubsService.joinClub(req.user.id, id));
}

// POST /api/clubs/:id/leave
async function leave(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  await clubsService.leaveClub(req.user.id, id);
  res.status(204).send();
}

// PUT /api/clubs/:id/book
async function setBook(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  const bookId = Number(body.bookId);
  if (!Number.isInteger(bookId) || bookId <= 0) {
    return res.status(400).json({ message: "bookId inválido" });
  }
  const club = await clubsService.setCurrentBook(
    id,
    req.user.id,
    isAdmin(req),
    bookId,
  );
  res.json(club);
}

// POST /api/clubs/:id/sessions
async function addSession(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  const body = req.body || {};
  const sessionDate = new Date(body.sessionDate);
  if (!body.sessionDate || Number.isNaN(sessionDate.getTime())) {
    return res.status(400).json({ message: "sessionDate inválida" });
  }
  let bookId = null;
  if (body.bookId !== undefined && body.bookId !== null) {
    bookId = Number(body.bookId);
    if (!Number.isInteger(bookId) || bookId <= 0) {
      return res.status(400).json({ message: "bookId inválido" });
    }
  }
  const session = await clubsService.addSession(
    id,
    req.user.id,
    isAdmin(req),
    bookId,
    sessionDate,
  );
  res.status(201).json(session);
}

// DELETE /api/clubs/:id/sessions/:sessionId
async function removeSession(req, res) {
  const id = parseId(req.params.id);
  const sessionId = parseId(req.params.sessionId);
  if (!id || !sessionId)
    return res.status(400).json({ message: "ID inválido" });
  await clubsService.deleteSession(id, sessionId, req.user.id, isAdmin(req));
  res.status(204).send();
}

// GET /api/clubs/:id/messages
async function messages(req, res) {
  const id = parseId(req.params.id);
  if (!id) return res.status(400).json({ message: "ID inválido" });
  res.json(await clubsService.getMessages(id, req.user.id));
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
  join,
  leave,
  setBook,
  addSession,
  removeSession,
  messages,
};
