const { mysqlTable, int, varchar, timestamp, mysqlEnum } = require('drizzle-orm/mysql-core')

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

// tabela dos utilizadores, o role pode ser leitor ou admin
const users = mysqlTable('users', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  role: mysqlEnum('role', ['leitor', 'admin']).notNull().default('leitor'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
})

module.exports = { authors, genres, users }
