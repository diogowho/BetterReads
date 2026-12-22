const { eq, and, inArray, desc } = require("drizzle-orm");
const db = require("../db");
const { lists, listBooks, books } = require("../db/schema");

async function findList(id) {
  return db.query.lists.findFirst({ where: eq(lists.id, id) });
}

async function findListWithBooks(query, id) {
  const rows = await query.select().from(lists).where(eq(lists.id, id));
  if (rows.length === 0) return null;
  const bookRows = await query
    .select({ listId: listBooks.listId, book: books })
    .from(listBooks)
    .leftJoin(books, eq(listBooks.bookId, books.id))
    .where(eq(listBooks.listId, id));
  return { ...rows[0], listBooks: bookRows };
}

function toListDto(list) {
  return {
    id: list.id,
    name: list.name,
    createdAt: list.createdAt,
    books: (list.listBooks || []).map((lb) => lb.book),
  };
}

async function createList(userId, name) {
  const existing = await db
    .select()
    .from(lists)
    .where(and(eq(lists.userId, userId), eq(lists.name, name)));
  if (existing.length > 0) {
    const err = new Error("Já tens uma lista com este nome");
    err.status = 409;
    throw err;
  }
  const result = await db.insert(lists).values({ userId, name });
  const list = await findListWithBooks(db, Number(result[0].insertId));
  return toListDto(list);
}

async function myLists(userId) {
  const rows = await db
    .select()
    .from(lists)
    .where(eq(lists.userId, userId))
    .orderBy(desc(lists.createdAt));
  const ids = rows.map((l) => l.id);
  const bookRows =
    ids.length > 0
      ? await db
          .select({ listId: listBooks.listId, book: books })
          .from(listBooks)
          .leftJoin(books, eq(listBooks.bookId, books.id))
          .where(inArray(listBooks.listId, ids))
      : [];
  return rows.map((l) =>
    toListDto({ ...l, listBooks: bookRows.filter((lb) => lb.listId === l.id) }),
  );
}

// só o dono pode apagar ou editar a lista
async function deleteList(id, userId) {
  const list = await findList(id);
  if (!list) {
    const err = new Error("Lista não encontrada");
    err.status = 404;
    throw err;
  }
  if (list.userId !== userId) {
    const err = new Error("Só podes apagar as tuas listas");
    err.status = 403;
    throw err;
  }
  await db.delete(lists).where(eq(lists.id, id));
}

// substitui os livros da lista pelos bookIds dados
async function setListBooks(id, userId, bookIds) {
  const list = await findList(id);
  if (!list) {
    const err = new Error("Lista não encontrada");
    err.status = 404;
    throw err;
  }
  if (list.userId !== userId) {
    const err = new Error("Só podes editar as tuas listas");
    err.status = 403;
    throw err;
  }
  const rows = await db.select().from(books).where(inArray(books.id, bookIds));
  if (rows.length !== bookIds.length) {
    const err = new Error("Um ou mais livros não existem");
    err.status = 400;
    throw err;
  }
  await db.transaction(async (tx) => {
    await tx.delete(listBooks).where(eq(listBooks.listId, id));
    if (bookIds.length > 0) {
      await tx
        .insert(listBooks)
        .values(bookIds.map((bookId) => ({ listId: id, bookId })));
    }
  });
  return toListDto(await findListWithBooks(db, id));
}

module.exports = { createList, myLists, deleteList, setListBooks };
