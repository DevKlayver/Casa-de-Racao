module.exports = function operacoes(paths) {
  const json = (schema, example) => ({ 'application/json': { schema, example } });
  const inteiro = { type: 'integer', minimum: 1, maximum: 10000000 };
  const ref = (name) => ({ $ref: '#/components/schemas/' + name });
  const erro = (description) => ({ description, content: json(ref('Erro'), { erro: description }) });
  const chave = { type: 'string', format: 'uuid' };
  const exemplo = { chave: 'b8d68cfb-cb9b-4dc8-a587-ec4e204acaf6', itens: [{ racaoId: 1, quantidade: 250 }] };
  paths['/pedidos'] = { post: { tags: ['caixa'], summary: 'Finalizar carrinho em uma transação',
    description: 'Reenviar a mesma chave e os mesmos itens retorna o comprovante original sem repetir a baixa.',
    requestBody: { required: true, content: json({ type: 'object', required: ['chave','itens'], properties: {
      chave, itens: { type: 'array', minItems: 1, maxItems: 50, items: ref('VendaEntrada') } } }, exemplo) },
    responses: { 200: { description: 'Comprovante do pedido', content: json({ type: 'object', properties: {
      chave, criadaEm: { type: 'string', format: 'date-time' }, totalCentavos: { type: 'integer' },
      itens: { type: 'array', items: ref('Venda') } } }, { chave: exemplo.chave, criadaEm:'2026-11-23T12:00:00Z',totalCentavos:498,
      itens:[{id:1,racaoId:1,nomeRacao:'Mistura para calopsitas',quantidade:250,modalidade:'GRANEL',precoCentavos:1990,totalCentavos:498,criadaEm:'2026-11-23T12:00:00Z'}] }) },
    400: erro('Entrada inválida'), 404: erro('Ração não encontrada'), 409: erro('Conflito no fechamento'), 500: erro('Falha interna') } } };
  paths['/racoes/{id}/reposicoes'] = { post: { tags: ['racoes'], summary: 'Somar quantidade ao estoque',
    parameters: [{ name:'id',in:'path',required:true,schema:inteiro,example:1 }],
    requestBody: { required:true,content:json({ type:'object', required:['quantidade'],properties:{quantidade:inteiro} }, {quantidade:1000}) },
    responses: { 200:{description:'Estoque atualizado',content:json(ref('Racao'),{id:1,nome:'Mistura para calopsitas',especieId:1,modalidade:'GRANEL',precoCentavos:1990,estoque:6000})},
    400:erro('Quantidade inválida'),404:erro('Ração não encontrada'),500:erro('Falha interna') } } };
};
