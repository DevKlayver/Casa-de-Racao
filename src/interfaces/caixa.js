const { z } = require('zod');
const { id, vendas } = require('./esquemas');
const pedido = z.object({ chave: z.string().uuid(), itens: z.array(vendas).min(1).max(50) }).strict();
const reposicao = z.object({ quantidade: z.number().int().positive().max(10000000) }).strict();
module.exports = (loja) => ({
  fechar: async (req, res) => res.status(200).json(await loja.fechar(pedido.parse(req.body))),
  repor: async (req, res) => res.json(await loja.repor(id.parse(req.params.id), reposicao.parse(req.body).quantidade)),
});
