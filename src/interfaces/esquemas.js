const { z } = require('zod');
const id = z.coerce.number().int().positive().safe();
const inteiro = z.number().int().min(1).max(10000000);
const nome = z.string().trim().min(1).max(100);
const especies = z.object({ nome }).strict();
const racoes = z.object({
  nome, especieId: inteiro, modalidade: z.enum(['GRANEL', 'EMBALAGEM']),
  precoCentavos: inteiro, estoque: inteiro.min(0),
}).strict();
const vendas = z.object({ racaoId: inteiro, quantidade: inteiro }).strict();
const filtros = z.object({ especieId: id.optional() }).strict();
module.exports = { id, especies, racoes, vendas, filtros };
