const express = require('express')
const authorsRoutes = require('./routes/authors')
const genresRoutes = require('./routes/genres')
const booksRoutes = require('./routes/books')
const authRoutes = require('./routes/auth')
const swaggerDocs = require('./docs/swagger')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const app = express()

app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/authors', authorsRoutes)
app.use('/api/genres', genresRoutes)
app.use('/api/books', booksRoutes)
swaggerDocs(app)

app.use(notFound)
app.use(errorHandler)

module.exports = app
