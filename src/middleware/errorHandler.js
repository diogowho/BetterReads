// responde 404 quando nenhuma rota corresponde ao pedido
function notFound(req, res) {
  res.status(404).json({ message: 'Rota não encontrada' })
}

// apanha os erros lançados nos controllers e services e responde 500
function errorHandler(err, req, res, next) {
  console.error(err)
  res.status(500).json({ message: 'Erro interno do servidor' })
}

module.exports = { notFound, errorHandler }
