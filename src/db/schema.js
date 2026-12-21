const {
  mysqlTable,
  int,
  varchar,
  text,
  timestamp,
  mysqlEnum,
  primaryKey,
  unique,
} = require("drizzle-orm/mysql-core");
const { relations } = require("drizzle-orm");

// tabela dos autores
const authors = mysqlTable("authors", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
});

// tabela dos géneros literários
const genres = mysqlTable("genres", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull().unique(),
});

// tabela dos livros, ligado a autores e géneros por tabelas intermédias
const books = mysqlTable("books", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  isbn: varchar("isbn", { length: 20 }).notNull().unique(),
  publicationYear: int("publication_year"),
  pages: int("pages"),
  synopsis: text("synopsis"),
  coverUrl: varchar("cover_url", { length: 500 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// tabela intermédia livros/autores (um livro pode ter vários autores)
const bookAuthors = mysqlTable(
  "book_authors",
  {
    bookId: int("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    authorId: int("author_id")
      .notNull()
      .references(() => authors.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.bookId, t.authorId] }),
  }),
);

// tabela intermédia livros/géneros
const bookGenres = mysqlTable(
  "book_genres",
  {
    bookId: int("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    genreId: int("genre_id")
      .notNull()
      .references(() => genres.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.bookId, t.genreId] }),
  }),
);

const booksRelations = relations(books, ({ many }) => ({
  bookAuthors: many(bookAuthors),
  bookGenres: many(bookGenres),
}));

const bookAuthorsRelations = relations(bookAuthors, ({ one }) => ({
  book: one(books, { fields: [bookAuthors.bookId], references: [books.id] }),
  author: one(authors, {
    fields: [bookAuthors.authorId],
    references: [authors.id],
  }),
}));

const bookGenresRelations = relations(bookGenres, ({ one }) => ({
  book: one(books, { fields: [bookGenres.bookId], references: [books.id] }),
  genre: one(genres, { fields: [bookGenres.genreId], references: [genres.id] }),
}));

// tabela das críticas, um utilizador só pode criticar o mesmo livro uma vez
const reviews = mysqlTable(
  "reviews",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bookId: int("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    rating: int("rating").notNull(),
    text: text("text"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    uniqueUserBook: unique("reviews_user_book_unique").on(t.userId, t.bookId),
  }),
);

const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
  book: one(books, { fields: [reviews.bookId], references: [books.id] }),
}));

// estante pessoal: cada utilizador marca um livro como quero_ler, a_ler ou lido
const shelves = mysqlTable(
  "shelves",
  {
    id: int("id").autoincrement().primaryKey(),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    bookId: int("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    status: mysqlEnum("status", ["quero_ler", "a_ler", "lido"]).notNull(),
    updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
  },
  (t) => ({
    uniqueUserBook: unique("shelves_user_book_unique").on(t.userId, t.bookId),
  }),
);

// listas personalizadas de livros de um utilizador
const lists = mysqlTable("lists", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// livros de cada lista personalizada
const listBooks = mysqlTable(
  "list_books",
  {
    listId: int("list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    bookId: int("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.listId, t.bookId] }),
  }),
);

const shelvesRelations = relations(shelves, ({ one }) => ({
  user: one(users, { fields: [shelves.userId], references: [users.id] }),
  book: one(books, { fields: [shelves.bookId], references: [books.id] }),
}));

const listsRelations = relations(lists, ({ one, many }) => ({
  user: one(users, { fields: [lists.userId], references: [users.id] }),
  listBooks: many(listBooks),
}));

const listBooksRelations = relations(listBooks, ({ one }) => ({
  list: one(lists, { fields: [listBooks.listId], references: [lists.id] }),
  book: one(books, { fields: [listBooks.bookId], references: [books.id] }),
}));

// clubes de leitura, o dono é um utilizador e o livro em discussão é opcional
const clubs = mysqlTable("clubs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  ownerId: int("owner_id")
    .notNull()
    .references(() => users.id),
  currentBookId: int("current_book_id").references(() => books.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// membros de cada clube
const clubMembers = mysqlTable(
  "club_members",
  {
    clubId: int("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    userId: int("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at").notNull().defaultNow(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.clubId, t.userId] }),
  }),
);

// sessões de leitura agendadas de cada clube
const clubSessions = mysqlTable("club_sessions", {
  id: int("id").autoincrement().primaryKey(),
  clubId: int("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  bookId: int("book_id").references(() => books.id, { onDelete: "set null" }),
  sessionDate: timestamp("session_date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

const clubsRelations = relations(clubs, ({ one, many }) => ({
  owner: one(users, { fields: [clubs.ownerId], references: [users.id] }),
  currentBook: one(books, {
    fields: [clubs.currentBookId],
    references: [books.id],
  }),
  members: many(clubMembers),
  sessions: many(clubSessions),
}));

const clubMembersRelations = relations(clubMembers, ({ one }) => ({
  club: one(clubs, { fields: [clubMembers.clubId], references: [clubs.id] }),
  user: one(users, { fields: [clubMembers.userId], references: [users.id] }),
}));

const clubSessionsRelations = relations(clubSessions, ({ one }) => ({
  club: one(clubs, { fields: [clubSessions.clubId], references: [clubs.id] }),
  book: one(books, { fields: [clubSessions.bookId], references: [books.id] }),
}));

// mensagens do chat de cada clube
const clubMessages = mysqlTable("club_messages", {
  id: int("id").autoincrement().primaryKey(),
  clubId: int("club_id")
    .notNull()
    .references(() => clubs.id, { onDelete: "cascade" }),
  userId: int("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

const clubMessagesRelations = relations(clubMessages, ({ one }) => ({
  club: one(clubs, { fields: [clubMessages.clubId], references: [clubs.id] }),
  user: one(users, { fields: [clubMessages.userId], references: [users.id] }),
}));

// tabela dos utilizadores, o role pode ser leitor ou admin
const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }), // null em contas criadas com Google OAuth
  googleId: varchar("google_id", { length: 255 }).unique(),
  role: mysqlEnum("role", ["leitor", "admin"]).notNull().default("leitor"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

module.exports = {
  authors,
  genres,
  users,
  books,
  bookAuthors,
  bookGenres,
  booksRelations,
  bookAuthorsRelations,
  bookGenresRelations,
  reviews,
  reviewsRelations,
  shelves,
  shelvesRelations,
  lists,
  listsRelations,
  listBooks,
  listBooksRelations,
  clubs,
  clubsRelations,
  clubMembers,
  clubMembersRelations,
  clubSessions,
  clubSessionsRelations,
  clubMessages,
  clubMessagesRelations,
};
