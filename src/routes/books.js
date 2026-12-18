const express = require('express')
const controller = require('../controllers/booksController')
const reviewsController = require('../controllers/reviewsController')
const { authenticate, requireAdmin } = require('../middleware/auth')

const router = express.Router()

// leitura é pública, escrita só para administradores
router.get('/', controller.list)
router.get('/:id', controller.getById)
router.get('/:id/reviews', reviewsController.listForBook)
router.get('/:id/rating', reviewsController.bookRating)
router.post('/', authenticate, requireAdmin, controller.create)
router.put('/:id', authenticate, requireAdmin, controller.update)
router.delete('/:id', authenticate, requireAdmin, controller.remove)

module.exports = router
