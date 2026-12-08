const { ZodError } = require('zod');
const Erro = require('../domain/erro');
module.exports = function erros(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ZodError) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: err.issues });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ erro: 'JSON inválido.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Corpo muito grande.' });
  if (err instanceof Erro) return res.status(err.status).json({ erro: err.message });
  if (err.name === 'SequelizeUniqueConstraintError') return res.status(409).json({ erro: 'Nome já cadastrado.' });
  console.error(err);
  return res.status(500).json({ erro: 'Falha interna.' });
};
