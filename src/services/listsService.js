const { eq, and, inArray } = require("drizzle-orm");
const db = require("../db");
const { lists, listBooks, books } = require("../db/schema");

async function findList(id) {
  return db.query.lists.findFirst({ where: eq(lists.id, id) });
}

const listWithBooks = { listBooks: { with: { book: true } } };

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
  const list = await db.query.lists.findFirst({
    where: eq(lists.id, Number(result[0].insertId)),
    with: listWithBooks,
  });
  return toListDto(list);
}

async function myLists(userId) {
  const rows = await db.query.lists.findMany({
    where: eq(lists.userId, userId),
    with: listWithBooks,
    orderBy: (l, { desc }) => [desc(l.createdAt)],
  });
  return rows.map(toListDto);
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
  return toListDto(
    await db.query.lists.findFirst({
      where: eq(lists.id, id),
      with: listWithBooks,
    }),
  );
}

module.exports = { createList, myLists, deleteList, setListBooks };
