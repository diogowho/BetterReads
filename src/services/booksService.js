const { eq, and, inArray, like, asc, desc, sql } = require("drizzle-orm");
const db = require("../db");
const {
  books,
  bookAuthors,
  bookGenres,
  authors,
  genres,
} = require("../db/schema");
const openLibraryService = require("./openLibraryService");
const { getBookRating } = require("./reviewsService");

// converte o resultado com relações no formato devolvido pela API
function toBookDto(book) {
  return {
    id: book.id,
    title: book.title,
    isbn: book.isbn,
    publicationYear: book.publicationYear,
    pages: book.pages,
    synopsis: book.synopsis,
    coverUrl: book.coverUrl,
    authors: (book.bookAuthors || []).map((ba) => ba.author),
    genres: (book.bookGenres || []).map((bg) => bg.genre),
    averageRating:
      book.avgRating != null
        ? Math.round(Number(book.avgRating) * 100) / 100
        : null,
  };
}

async function findBookWithRelations(query, id) {
  const rows = await query.select().from(books).where(eq(books.id, id));
  if (rows.length === 0) return null;
  const authorsRows = await query
    .select({ bookId: bookAuthors.bookId, author: authors })
    .from(bookAuthors)
    .leftJoin(authors, eq(bookAuthors.authorId, authors.id))
    .where(eq(bookAuthors.bookId, id));
  const genresRows = await query
    .select({ bookId: bookGenres.bookId, genre: genres })
    .from(bookGenres)
    .leftJoin(genres, eq(bookGenres.genreId, genres.id))
    .where(eq(bookGenres.bookId, id));
  return { ...rows[0], bookAuthors: authorsRows, bookGenres: genresRows };
}

// garante que todos os ids de autores existem
async function checkAuthorsExist(authorIds) {
  const rows = await db
    .select()
    .from(authors)
    .where(inArray(authors.id, authorIds));
  if (rows.length !== authorIds.length) {
    const err = new Error("Um ou mais autores não existem");
    err.status = 400;
    throw err;
  }
}

// garante que todos os ids de géneros existem
async function checkGenresExist(genreIds) {
  if (genreIds.length === 0) return;
  const rows = await db
    .select()
    .from(genres)
    .where(inArray(genres.id, genreIds));
  if (rows.length !== genreIds.length) {
    const err = new Error("Um ou mais géneros não existem");
    err.status = 400;
    throw err;
  }
}

// lista paginada com filtros e ordenação
async function listBooks(query) {
  const { page, limit, q, genreId, authorId, minRating, sort } = query;

  // média de classificações de cada livro, usada no filtro e na ordenação
  // os nomes de tabela e colunas são estáticos, escritos de propósito com aliases
  const avgRating = sql`(select avg(r.rating) from reviews r where r.book_id = books.id)`;

  const conditions = [];
  if (q) conditions.push(like(books.title, `%${q}%`));
  if (genreId) {
    conditions.push(
      sql`exists (select 1 from book_genres bg where bg.book_id = books.id and bg.genre_id = ${genreId})`,
    );
  }
  if (authorId) {
    conditions.push(
      sql`exists (select 1 from book_authors ba where ba.book_id = books.id and ba.author_id = ${authorId})`,
    );
  }
  if (minRating !== undefined)
    conditions.push(sql`(${avgRating}) >= ${minRating}`);
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const totalRows = await db
    .select({ total: sql`count(*)` })
    .from(books)
    .where(where);
  const total = Number(totalRows[0].total);

  let orderBy;
  if (sort === "title") orderBy = asc(books.title);
  else if (sort === "year") orderBy = desc(books.publicationYear);
  else if (sort === "rating") orderBy = sql`avg_rating desc`;
  else orderBy = desc(books.createdAt);

  const rows = await db
    .select({ book: books, avgRating: avgRating.as("avg_rating") })
    .from(books)
    .where(where)
    .orderBy(orderBy)
    .limit(limit)
    .offset((page - 1) * limit);

  const ids = rows.map((r) => r.book.id);
  const authorsRows =
    ids.length > 0
      ? await db
          .select({ bookId: bookAuthors.bookId, author: authors })
          .from(bookAuthors)
          .leftJoin(authors, eq(bookAuthors.authorId, authors.id))
          .where(inArray(bookAuthors.bookId, ids))
      : [];
  const genresRows =
    ids.length > 0
      ? await db
          .select({ bookId: bookGenres.bookId, genre: genres })
          .from(bookGenres)
          .leftJoin(genres, eq(bookGenres.genreId, genres.id))
          .where(inArray(bookGenres.bookId, ids))
      : [];

  const data = rows.map((r) =>
    toBookDto({
      ...r.book,
      bookAuthors: authorsRows.filter((ba) => ba.bookId === r.book.id),
      bookGenres: genresRows.filter((bg) => bg.bookId === r.book.id),
      avgRating: r.avgRating,
    }),
  );

  return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
}

async function getBookById(id) {
  const book = await findBookWithRelations(db, id);
  if (!book) return null;
  const dto = toBookDto(book);
  const rating = await getBookRating(id);
  dto.averageRating = rating.average;
  dto.reviewCount = rating.total;
  return dto;
}

async function createBook(data) {
  const existing = await db
    .select()
    .from(books)
    .where(eq(books.isbn, data.isbn));
  if (existing.length > 0) {
    const err = new Error("ISBN já está registado");
    err.status = 409;
    throw err;
  }
  await checkAuthorsExist(data.authorIds);
  await checkGenresExist(data.genreIds);
  return db.transaction(async (tx) => {
    const result = await tx.insert(books).values({
      title: data.title,
      isbn: data.isbn,
      publicationYear: data.publicationYear ?? null,
      pages: data.pages ?? null,
      synopsis: data.synopsis ?? null,
      coverUrl: data.coverUrl ?? null,
    });
    const bookId = Number(result[0].insertId);
    await tx
      .insert(bookAuthors)
      .values(data.authorIds.map((authorId) => ({ bookId, authorId })));
    if (data.genreIds.length > 0) {
      await tx
        .insert(bookGenres)
        .values(data.genreIds.map((genreId) => ({ bookId, genreId })));
    }
    const book = await findBookWithRelations(tx, bookId);
    return toBookDto(book);
  });
}

async function updateBook(id, data) {
  if (data.isbn) {
    const existing = await db
      .select()
      .from(books)
      .where(eq(books.isbn, data.isbn));
    if (existing.length > 0 && existing[0].id !== id) {
      const err = new Error("ISBN já está registado");
      err.status = 409;
      throw err;
    }
  }
  if (data.authorIds) await checkAuthorsExist(data.authorIds);
  if (data.genreIds) await checkGenresExist(data.genreIds);
  await db.transaction(async (tx) => {
    const fields = {};
    for (const key of [
      "title",
      "isbn",
      "publicationYear",
      "pages",
      "synopsis",
      "coverUrl",
    ]) {
      if (data[key] !== undefined) fields[key] = data[key];
    }
    if (Object.keys(fields).length > 0) {
      await tx.update(books).set(fields).where(eq(books.id, id));
    }
    if (data.authorIds) {
      await tx.delete(bookAuthors).where(eq(bookAuthors.bookId, id));
      await tx
        .insert(bookAuthors)
        .values(data.authorIds.map((authorId) => ({ bookId: id, authorId })));
    }
    if (data.genreIds) {
      await tx.delete(bookGenres).where(eq(bookGenres.bookId, id));
      if (data.genreIds.length > 0) {
        await tx
          .insert(bookGenres)
          .values(data.genreIds.map((genreId) => ({ bookId: id, genreId })));
      }
    }
  });
  return getBookById(id);
}

// serviço composto: vai buscar o livro à Open Library pelo ISBN,
// cria os autores que ainda não existem localmente e guarda o livro na BD
async function importBook(isbn, genreIds) {
  const data = await openLibraryService.fetchBookByIsbn(isbn);
  const authorIds = [];
  for (const name of data.authorNames) {
    const existing = await db
      .select()
      .from(authors)
      .where(eq(authors.name, name));
    if (existing.length > 0) {
      authorIds.push(existing[0].id);
    } else {
      const result = await db.insert(authors).values({ name });
      authorIds.push(Number(result[0].insertId));
    }
  }
  if (authorIds.length === 0) {
    const err = new Error("A Open Library não devolveu autores para este ISBN");
    err.status = 422;
    throw err;
  }
  return createBook({
    title: data.title,
    isbn,
    publicationYear: data.firstPublishYear,
    pages: data.numberOfPages,
    synopsis: data.description,
    coverUrl: data.coverUrl,
    authorIds,
    genreIds,
  });
}

async function deleteBook(id) {
  // as linhas das tabelas intermédias são apagadas em cascata
  await db.delete(books).where(eq(books.id, id));
}

module.exports = {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  importBook,
};
