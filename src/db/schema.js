const { mysqlTable, int, varchar } = require('drizzle-orm/mysql-core')

// tabela dos autores
const authors = mysqlTable('authors', {
  id: int('id').autoincrement().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
})

module.exports = { authors }
