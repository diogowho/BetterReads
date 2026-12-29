const { eq, and, inArray, desc, sql } = require("drizzle-orm");
const db = require("../db");
const {
  clubs,
  clubMembers,
  clubSessions,
  clubMessages,
  books,
  users,
} = require("../db/schema");

async function findClubWithRelations(query, id) {
  const rows = await query
    .select({ club: clubs, owner: users, currentBook: books })
    .from(clubs)
    .leftJoin(users, eq(clubs.ownerId, users.id))
    .leftJoin(books, eq(clubs.currentBookId, books.id))
    .where(eq(clubs.id, id));
  if (rows.length === 0) return null;
  const members = await query
    .select({
      clubId: clubMembers.clubId,
      joinedAt: clubMembers.joinedAt,
      user: users,
    })
    .from(clubMembers)
    .leftJoin(users, eq(clubMembers.userId, users.id))
    .where(eq(clubMembers.clubId, id));
  const sessions = await query
    .select({
      id: clubSessions.id,
      sessionDate: clubSessions.sessionDate,
      book: books,
    })
    .from(clubSessions)
    .leftJoin(books, eq(clubSessions.bookId, books.id))
    .where(eq(clubSessions.clubId, id));
  return {
    ...rows[0].club,
    owner: rows[0].owner,
    currentBook: rows[0].currentBook,
    members,
    sessions,
  };
}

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
  const club = await findClubWithRelations(db, id);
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
    const club = await findClubWithRelations(tx, clubId);
    return toClubDto(club);
  });
}

// lista de clubes paginada
async function listClubs(query) {
  const { page = 1, limit = 20 } = query || {};
  const totalRows = await db.select({ total: sql`count(*)` }).from(clubs);
  const total = Number(totalRows[0].total);
  const rows = await db
    .select({ club: clubs, owner: users, currentBook: books })
    .from(clubs)
    .leftJoin(users, eq(clubs.ownerId, users.id))
    .leftJoin(books, eq(clubs.currentBookId, books.id))
    .orderBy(desc(clubs.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);
  const ids = rows.map((r) => r.club.id);
  const memberRows =
    ids.length > 0
      ? await db
          .select({ clubId: clubMembers.clubId })
          .from(clubMembers)
          .where(inArray(clubMembers.clubId, ids))
      : [];
  return {
    data: rows.map((r) => ({
      id: r.club.id,
      name: r.club.name,
      description: r.club.description,
      owner: r.owner ? { id: r.owner.id, name: r.owner.name } : null,
      currentBook: r.currentBook || null,
      memberCount: memberRows.filter((m) => m.clubId === r.club.id).length,
      createdAt: r.club.createdAt,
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
  const rows = await db
    .select({ session: clubSessions, book: books })
    .from(clubSessions)
    .leftJoin(books, eq(clubSessions.bookId, books.id))
    .where(eq(clubSessions.id, Number(result[0].insertId)));
  return rows.length > 0 ? { ...rows[0].session, book: rows[0].book } : null;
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
  const rows = await db
    .select({ message: clubMessages, user: users })
    .from(clubMessages)
    .leftJoin(users, eq(clubMessages.userId, users.id))
    .where(eq(clubMessages.id, Number(result[0].insertId)));
  return toMessageDto({ ...rows[0].message, user: rows[0].user });
}

// histórico do chat, do mais recente para o mais antigo, limitado a 50
async function getMessages(clubId, userId) {
  await getClubOr404(clubId);
  await assertMember(clubId, userId);
  const rows = await db
    .select({ message: clubMessages, user: users })
    .from(clubMessages)
    .leftJoin(users, eq(clubMessages.userId, users.id))
    .where(eq(clubMessages.clubId, clubId))
    .orderBy(desc(clubMessages.createdAt))
    .limit(50);
  return rows
    .reverse()
    .map((r) => toMessageDto({ ...r.message, user: r.user }));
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
