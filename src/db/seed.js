require("dotenv").config();
const bcrypt = require("bcrypt");
const { eq, and } = require("drizzle-orm");
const db = require("./index");
const {
  authors,
  genres,
  books,
  bookAuthors,
  bookGenres,
  users,
  clubs,
  clubMembers,
  clubSessions,
  reviews,
} = require("./schema");

// insere se ainda não existir (por coluna única) e devolve o id
async function upsertBy(table, column, value, values) {
  const rows = await db.select().from(table).where(eq(column, value));
  if (rows.length > 0) return { id: rows[0].id, created: false };
  const result = await db.insert(table).values(values);
  return { id: Number(result[0].insertId), created: true };
}

async function seed() {
  const admin = await upsertBy(
    users,
    users.email,
    "betterreads@diogocastro.net",
    {
      name: "Diogo Castro",
      email: "betterreads@diogocastro.net",
      passwordHash: await bcrypt.hash("admin123", 10),
      role: "admin",
    },
  );
  const leitor = await upsertBy(users, users.email, "leitor@diogocastro.net", {
    name: "Leitor Demo",
    email: "leitor@diogocastro.net",
    passwordHash: await bcrypt.hash("leitor123", 10),
    role: "leitor",
  });
  console.log(
    `utilizadores: admin #${admin.id} (${admin.created ? "criado" : "já existia"}), leitor #${leitor.id} (${leitor.created ? "criado" : "já existia"})`,
  );

  // autores e géneros
  const saramago = await upsertBy(authors, authors.name, "José Saramago", {
    name: "José Saramago",
  });
  const pessoa = await upsertBy(authors, authors.name, "Fernando Pessoa", {
    name: "Fernando Pessoa",
  });
  const marquez = await upsertBy(
    authors,
    authors.name,
    "Gabriel García Márquez",
    { name: "Gabriel García Márquez" },
  );
  const romance = await upsertBy(genres, genres.name, "Romance", {
    name: "Romance",
  });
  const poesia = await upsertBy(genres, genres.name, "Poesia", {
    name: "Poesia",
  });
  const realismo = await upsertBy(genres, genres.name, "Realismo mágico", {
    name: "Realismo mágico",
  });

  // livros com capas da Open Library (por ISBN)
  const cover = (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`;
  const livros = [
    {
      title: "Ensaio sobre a Cegueira",
      isbn: "9789897160000",
      year: 1995,
      pages: 352,
      synopsis: "Uma epidemia de cegueira branca assola uma cidade anónima.",
      authorId: saramago.id,
      genreId: romance.id,
    },
    {
      title: "Memorial do Convento",
      isbn: "9789897160017",
      year: 1982,
      pages: 368,
      synopsis:
        "Baltasar e Blimunda e o padre Bartolomeu de Gusmão, em pleno século XVIII.",
      authorId: saramago.id,
      genreId: romance.id,
    },
    {
      title: "Livro do Desassossego",
      isbn: "9789897160024",
      year: 1982,
      pages: 480,
      synopsis: "Fragmentos do semi-heterónimo Bernardo Soares.",
      authorId: pessoa.id,
      genreId: poesia.id,
    },
    {
      title: "Crónica de uma Morte Anunciada",
      isbn: "9788433910009",
      year: 1981,
      pages: 120,
      synopsis: "Toda a gente sabia que iam matar Santiago Nasar.",
      authorId: marquez.id,
      genreId: realismo.id,
    },
  ];
  const bookIds = [];
  for (const l of livros) {
    const b = await upsertBy(books, books.isbn, l.isbn, {
      title: l.title,
      isbn: l.isbn,
      publicationYear: l.year,
      pages: l.pages,
      synopsis: l.synopsis,
      coverUrl: cover(l.isbn),
    });
    bookIds.push(b.id);
    // liga autor e género se o livro foi criado agora
    if (b.created) {
      await db
        .insert(bookAuthors)
        .values({ bookId: b.id, authorId: l.authorId });
      await db.insert(bookGenres).values({ bookId: b.id, genreId: l.genreId });
    }
  }
  console.log(`livros: ${livros.length} (ids ${bookIds.join(", ")})`);

  // um clube com sessão agendada e o livro em discussão
  const clube = await upsertBy(clubs, clubs.name, "Clube dos Leitores", {
    name: "Clube dos Leitores",
    description:
      "Lemos um livro por mês e discutimos nas sessões de terça-feira.",
    ownerId: admin.id,
    currentBookId: bookIds[0],
  });
  const memberRows = await db
    .select()
    .from(clubMembers)
    .where(
      and(eq(clubMembers.clubId, clube.id), eq(clubMembers.userId, admin.id)),
    );
  if (memberRows.length === 0) {
    await db.insert(clubMembers).values({ clubId: clube.id, userId: admin.id });
  }
  const sessionRows = await db
    .select()
    .from(clubSessions)
    .where(eq(clubSessions.clubId, clube.id));
  if (sessionRows.length === 0) {
    await db
      .insert(clubSessions)
      .values({
        clubId: clube.id,
        bookId: bookIds[0],
        sessionDate: new Date("2027-01-12T18:00:00"),
      });
  }
  console.log(
    `clube: #${clube.id} (${clube.created ? "criado" : "já existia"})`,
  );

  // uma crítica de exemplo para o primeiro livro
  const existingReview = await db
    .select()
    .from(reviews)
    .where(eq(reviews.bookId, bookIds[0]));
  if (existingReview.length === 0) {
    await db
      .insert(reviews)
      .values({
        userId: leitor.id,
        bookId: bookIds[0],
        rating: 5,
        text: "Um livro marcante, recomendo a toda a gente.",
      });
    console.log("crítica de exemplo criada");
  } else {
    console.log("crítica de exemplo já existia");
  }
}

seed()
  .then(() => {
    console.log("seed concluído");
    process.exit(0);
  })
  .catch((err) => {
    console.error("erro no seed:", err);
    process.exit(1);
  });
