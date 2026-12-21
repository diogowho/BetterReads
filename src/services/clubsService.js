const { eq, and, sql } = require("drizzle-orm");
const db = require("../db");
const {
  clubs,
  clubMembers,
  clubSessions,
  clubMessages,
  books,
} = require("../db/schema");

const clubWithRelations = {
  owner: true,
  currentBook: true,
  members: { with: { user: true } },
  sessions: { with: { book: true } },
};

// formato público do clube
function toClubDto(club) {
  return {
    id: club.id,
    name: club.name,
    description: club.description,
    owner: club.owner ? { id: club.owner.id, name: club.owner.name } : null,
    currentBook: club.currentBook || null,
    memberCount: (club.members || []).length,
    members: (club.members || []).map((m) => ({
      id: m.user.id,
      name: m.user.name,
      joinedAt: m.joinedAt,
    })),
    sessions: (club.sessions || []).map((s) => ({
      id: s.id,
      book: s.book || null,
      sessionDate: s.sessionDate,
    })),
    createdAt: club.createdAt,
  };
}

async function findClub(id) {
  return db.query.clubs.findFirst({ where: eq(clubs.id, id) });
}

function assertCanManage(club, userId, isAdmin) {
  if (club.ownerId !== userId && !isAdmin) {
    const err = new Error("Só o dono do clube ou um admin podem geri-lo");
    err.status = 403;
    throw err;
  }
}

async function getClubOr404(id) {
  const club = await db.query.clubs.findFirst({
    where: eq(clubs.id, id),
    with: clubWithRelations,
  });
  if (!club) {
    const err = new Error("Clube não encontrado");
    err.status = 404;
    throw err;
  }
  return club;
}

async function createClub(userId, name, description) {
  return db.transaction(async (tx) => {
    const result = await tx
      .insert(clubs)
      .values({ name, description: description ?? null, ownerId: userId });
    const clubId = Number(result[0].insertId);
    await tx.insert(clubMembers).values({ clubId, userId });
    const club = await tx.query.clubs.findFirst({
      where: eq(clubs.id, clubId),
      with: clubWithRelations,
    });
    return toClubDto(club);
  });
}

// lista de clubes paginada
async function listClubs(query) {
  const { page = 1, limit = 20 } = query || {};
  const totalRows = await db.select({ total: sql`count(*)` }).from(clubs);
  const total = Number(totalRows[0].total);
  const rows = await db.query.clubs.findMany({
    with: { owner: true, currentBook: true, members: true },
    orderBy: (c, { desc }) => [desc(c.createdAt)],
    limit,
    offset: (page - 1) * limit,
  });
  return {
    data: rows.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      owner: c.owner ? { id: c.owner.id, name: c.owner.name } : null,
      currentBook: c.currentBook || null,
      memberCount: (c.members || []).length,
      createdAt: c.createdAt,
    })),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  };
}

async function getClubById(id) {
  return toClubDto(await getClubOr404(id));
}

async function joinClub(userId, clubId) {
  await getClubOr404(clubId);
  const existing = await db
    .select()
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)));
  if (existing.length > 0) {
    const err = new Error("Já és membro deste clube");
    err.status = 409;
    throw err;
  }
  await db.insert(clubMembers).values({ clubId, userId });
  return getClubById(clubId);
}

async function leaveClub(userId, clubId) {
  const club = await getClubOr404(clubId);
  if (club.ownerId === userId) {
    const err = new Error(
      "O dono não pode sair do próprio clube, apaga-o primeiro",
    );
    err.status = 400;
    throw err;
  }
  const existing = await db
    .select()
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)));
  if (existing.length === 0) {
    const err = new Error("Não és membro deste clube");
    err.status = 404;
    throw err;
  }
  await db
    .delete(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)));
}

async function updateClub(id, userId, isAdmin, data) {
  const club = await findClub(id);
  if (!club) {
    const err = new Error("Clube não encontrado");
    err.status = 404;
    throw err;
  }
  assertCanManage(club, userId, isAdmin);
  const fields = {};
  if (data.name !== undefined) fields.name = data.name;
  if (data.description !== undefined) fields.description = data.description;
  if (data.currentBookId !== undefined) {
    if (data.currentBookId !== null) {
      const book = await db.query.books.findFirst({
        where: eq(books.id, data.currentBookId),
      });
      if (!book) {
        const err = new Error("Livro não encontrado");
        err.status = 404;
        throw err;
      }
    }
    fields.currentBookId = data.currentBookId;
  }
  if (Object.keys(fields).length > 0) {
    await db.update(clubs).set(fields).where(eq(clubs.id, id));
  }
  return getClubById(id);
}

async function deleteClub(id, userId, isAdmin) {
  const club = await findClub(id);
  if (!club) {
    const err = new Error("Clube não encontrado");
    err.status = 404;
    throw err;
  }
  assertCanManage(club, userId, isAdmin);
  await db.delete(clubs).where(eq(clubs.id, id));
}

async function setCurrentBook(id, userId, isAdmin, bookId) {
  return updateClub(id, userId, isAdmin, { currentBookId: bookId });
}

async function addSession(clubId, userId, isAdmin, bookId, sessionDate) {
  const club = await findClub(clubId);
  if (!club) {
    const err = new Error("Clube não encontrado");
    err.status = 404;
    throw err;
  }
  assertCanManage(club, userId, isAdmin);
  if (bookId !== null && bookId !== undefined) {
    const book = await db.query.books.findFirst({
      where: eq(books.id, bookId),
    });
    if (!book) {
      const err = new Error("Livro não encontrado");
      err.status = 404;
      throw err;
    }
  }
  const result = await db.insert(clubSessions).values({
    clubId,
    bookId: bookId ?? null,
    sessionDate,
  });
  const session = await db.query.clubSessions.findFirst({
    where: eq(clubSessions.id, Number(result[0].insertId)),
    with: { book: true },
  });
  return session;
}

async function deleteSession(clubId, sessionId, userId, isAdmin) {
  const club = await findClub(clubId);
  if (!club) {
    const err = new Error("Clube não encontrado");
    err.status = 404;
    throw err;
  }
  assertCanManage(club, userId, isAdmin);
  const session = await db.query.clubSessions.findFirst({
    where: and(eq(clubSessions.id, sessionId), eq(clubSessions.clubId, clubId)),
  });
  if (!session) {
    const err = new Error("Sessão não encontrada neste clube");
    err.status = 404;
    throw err;
  }
  await db.delete(clubSessions).where(eq(clubSessions.id, sessionId));
}

async function assertMember(clubId, userId) {
  const rows = await db
    .select()
    .from(clubMembers)
    .where(and(eq(clubMembers.clubId, clubId), eq(clubMembers.userId, userId)));
  if (rows.length === 0) {
    const err = new Error("Só membros do clube podem enviar mensagens");
    err.status = 403;
    throw err;
  }
}

function toMessageDto(m) {
  return {
    id: m.id,
    clubId: m.clubId,
    text: m.text,
    createdAt: m.createdAt,
    user: m.user ? { id: m.user.id, name: m.user.name } : null,
  };
}

async function addMessage(clubId, userId, text) {
  await getClubOr404(clubId);
  await assertMember(clubId, userId);
  const result = await db.insert(clubMessages).values({ clubId, userId, text });
  const message = await db.query.clubMessages.findFirst({
    where: eq(clubMessages.id, Number(result[0].insertId)),
    with: { user: true },
  });
  return toMessageDto(message);
}

// histórico do chat, do mais recente para o mais antigo, limitado a 50
async function getMessages(clubId, userId) {
  await getClubOr404(clubId);
  await assertMember(clubId, userId);
  const rows = await db.query.clubMessages.findMany({
    where: eq(clubMessages.clubId, clubId),
    with: { user: true },
    orderBy: (m, { desc }) => [desc(m.createdAt)],
    limit: 50,
  });
  return rows.reverse().map(toMessageDto);
}

module.exports = {
  createClub,
  listClubs,
  getClubById,
  joinClub,
  leaveClub,
  updateClub,
  deleteClub,
  setCurrentBook,
  addSession,
  deleteSession,
  addMessage,
  getMessages,
};
