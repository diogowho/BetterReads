const express = require('express')
const authorsRoutes = require('./routes/authors')
const swaggerDocs = require('./docs/swagger')
const { notFound, errorHandler } = require('./middleware/errorHandler')

const app = express()

app.use(express.json())

app.use('/api/authors', authorsRoutes)
swaggerDocs(app)

app.use(notFound)
app.use(errorHandler)

module.exports = app
