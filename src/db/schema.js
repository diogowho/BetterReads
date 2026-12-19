const { mysqlTable, int, varchar, text, timestamp, mysqlEnum, primaryKey, unique } = require('drizzle-orm/mysql-core')
const { relations } = require('drizzle-orm')

// tabela dos autores
const authors = mysqlTable('authors', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
})

// tabela dos géneros literários
const genres = mysqlTable('genres', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull().unique(),
})

// tabela dos livros, ligado a autores e géneros por tabelas intermédias
const books = mysqlTable('books', {
  id: int('id').autoincrement().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  isbn: varchar('isbn', { length: 20 }).notNull().unique(),
  publicationYear: int('publication_year'),
  pages: int('pages'),
  synopsis: text('synopsis'),
  coverUrl: varchar('cover_url', { length: 500 }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// tabela intermédia livros/autores (um livro pode ter vários autores)
const bookAuthors = mysqlTable('book_authors', {
  bookId: int('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  authorId: int('author_id').notNull().references(() => authors.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.bookId, t.authorId] }),
}))

// tabela intermédia livros/géneros
const bookGenres = mysqlTable('book_genres', {
  bookId: int('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  genreId: int('genre_id').notNull().references(() => genres.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.bookId, t.genreId] }),
}))

const booksRelations = relations(books, ({ many }) => ({
  bookAuthors: many(bookAuthors),
  bookGenres: many(bookGenres),
}))

const bookAuthorsRelations = relations(bookAuthors, ({ one }) => ({
  book: one(books, { fields: [bookAuthors.bookId], references: [books.id] }),
  author: one(authors, { fields: [bookAuthors.authorId], references: [authors.id] }),
}))

const bookGenresRelations = relations(bookGenres, ({ one }) => ({
  book: one(books, { fields: [bookGenres.bookId], references: [books.id] }),
  genre: one(genres, { fields: [bookGenres.genreId], references: [genres.id] }),
}))

// tabela das críticas, um utilizador só pode criticar o mesmo livro uma vez
const reviews = mysqlTable('reviews', {
  id: int('id').autoincrement().primaryKey(),
  userId: int('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: int('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  rating: int('rating').notNull(),
  text: text('text'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
}, (t) => ({
  uniqueUserBook: unique('reviews_user_book_unique').on(t.userId, t.bookId),
}))

const reviewsRelations = relations(reviews, ({ one }) => ({
  user: one(users, { fields: [reviews.userId], references: [users.id] }),
  book: one(books, { fields: [reviews.bookId], references: [books.id] }),
}))

// estante pessoal: cada utilizador marca um livro como quero_ler, a_ler ou lido
const shelves = mysqlTable('shelves', {
  id: int('id').autoincrement().primaryKey(),
  userId: int('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  bookId: int('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
  status: mysqlEnum('status', ['quero_ler', 'a_ler', 'lido']).notNull(),
  updatedAt: timestamp('updated_at').notNull().defaultNow().onUpdateNow(),
}, (t) => ({
  uniqueUserBook: unique('shelves_user_book_unique').on(t.userId, t.bookId),
}))

// listas personalizadas de livros de um utilizador
const lists = mysqlTable('lists', {
  id: int('id').autoincrement().primaryKey(),
  userId: int('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

// livros de cada lista personalizada
const listBooks = mysqlTable('list_books', {
  listId: int('list_id').notNull().references(() => lists.id, { onDelete: 'cascade' }),
  bookId: int('book_id').notNull().references(() => books.id, { onDelete: 'cascade' }),
}, (t) => ({
  pk: primaryKey({ columns: [t.listId, t.bookId] }),
}))

const shelvesRelations = relations(shelves, ({ one }) => ({
  user: one(users, { fields: [shelves.userId], references: [users.id] }),
  book: one(books, { fields: [shelves.bookId], references: [books.id] }),
}))

const listsRelations = relations(lists, ({ one, many }) => ({
  user: one(users, { fields: [lists.userId], references: [users.id] }),
  listBooks: many(listBooks),
}))

const listBooksRelations = relations(listBooks, ({ one }) => ({
  list: one(lists, { fields: [listBooks.listId], references: [lists.id] }),
  book: one(books, { fields: [listBooks.bookId], references: [books.id] }),
}))

// tabela dos utilizadores, o role pode ser leitor ou admin
const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: mysqlEnum('role', ['leitor', 'admin']).notNull().default('leitor'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

module.exports = { authors, genres, users, books, bookAuthors, bookGenres, booksRelations, bookAuthorsRelations, bookGenresRelations, reviews, reviewsRelations, shelves, shelvesRelations, lists, listsRelations, listBooks, listBooksRelations }
