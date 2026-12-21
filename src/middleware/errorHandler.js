// responde 404 quando nenhuma rota corresponde ao pedido
function notFound(req, res) {
  res.status(404).json({ message: "Rota não encontrada" });
}

// apanha os erros lançados nos controllers e services
// usa o status do erro quando existe, senão responde 500
function errorHandler(err, req, res, next) {
  console.error(err);
  if (err.status) return res.status(err.status).json({ message: err.message });
  res.status(500).json({ message: "Erro interno do servidor" });
}

module.exports = { notFound, errorHandler };
