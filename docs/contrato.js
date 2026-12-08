const ref = (nome) => ({ $ref: '#/components/schemas/' + nome });
const obj = (properties) => ({
  type: 'object', additionalProperties: false, required: Object.keys(properties), properties,
});
const numero = (minimum = 1) => ({ type: 'integer', minimum, maximum: 10000000 });
const chave = { type: 'integer', minimum: 1 };
const nome = { type: 'string', minLength: 1, maxLength: 100 };
const modo = { type: 'string', enum: ['GRANEL', 'EMBALAGEM'] };
const especie = { nome };
const racao = {
  nome, especieId: numero(), modalidade: modo,
  precoCentavos: { ...numero(), description: 'Preço por kg ou por embalagem.' },
  estoque: { ...numero(0), description: 'Gramas ou embalagens disponíveis.' },
};
const venda = { racaoId: numero(), quantidade: numero() };
const schemas = {
  EspecieEntrada: obj(especie), Especie: obj({ id: chave, ...especie }),
  RacaoEntrada: obj(racao), Racao: obj({ id: chave, ...racao }),
  VendaEntrada: obj(venda), Venda: obj({ id: chave, ...venda, nomeRacao: nome,
    modalidade: modo, precoCentavos: numero(), totalCentavos: { type: 'integer', minimum: 1 },
    criadaEm: { type: 'string', format: 'date-time' } }),
  Erro: { type: 'object', properties: { erro: { type: 'string' }, detalhes: { type: 'array', items: { type: 'object' } } } },
};
const exemplos = {
  Especie: { nome: 'Aves' },
  Racao: { nome: 'Mistura para calopsitas', especieId: 1, modalidade: 'GRANEL', precoCentavos: 1990, estoque: 5000 },
  Venda: { racaoId: 1, quantidade: 250 },
};
const nomes = { especies: 'Especie', racoes: 'Racao', vendas: 'Venda' };
const descricoes = { 400: 'Entrada inválida', 404: 'Registro não encontrado', 409: 'Conflito com a regra de negócio', 500: 'Falha interna' };
const json = (schema, example) => ({ 'application/json': { schema, example } });
function contrato() {
  const paths = {};
  for (const [rota, tipo] of Object.entries(nomes)) {
    const saida = { id: 1, ...exemplos[tipo] };
    if (tipo === 'Venda') Object.assign(saida, { nomeRacao: exemplos.Racao.nome, modalidade: 'GRANEL',
      precoCentavos: 1990, totalCentavos: 498, criadaEm: '2026-11-23T12:30:00.000Z' });
    for (const [metodo, individual, resumo] of [
      ['get', false, 'Listar registros'], ['post', false, tipo === 'Venda' ? 'Registrar venda e baixar estoque' : 'Cadastrar registro'],
      ['get', true, 'Consultar registro pelo ID'],
      ...(tipo === 'Venda' ? [] : [['put', true, 'Substituir cadastro completo'], ['delete', true, 'Excluir registro sem vínculos']]),
    ]) {
      const path = '/' + rota + (individual ? '/{id}' : '');
      const parametros = individual ? [{ name: 'id', in: 'path', required: true, schema: chave, example: 1 }] : [];
      const lista = metodo === 'get' && !individual;
      if (lista && tipo === 'Racao') parametros.push({ name: 'especieId', in: 'query', schema: chave, example: 1, description: 'Filtra pelo ID da espécie.' });
      const op = { tags: [rota], summary: resumo, parameters: parametros, responses: {} };
      const escrita = ['post', 'put'].includes(metodo);
      if (escrita) op.requestBody = { required: true, content: json(ref(tipo + 'Entrada'), exemplos[tipo]) };
      const status = metodo === 'post' ? 201 : metodo === 'delete' ? 204 : 200;
      op.responses[status] = status === 204 ? { description: 'Excluído' } : {
        description: status === 201 ? 'Criado' : 'Sucesso',
        content: json(lista ? { type: 'array', items: ref(tipo) } : ref(tipo), lista ? [saida] : saida),
      };
      for (const [codigo, descricao] of Object.entries(descricoes)) {
        if (codigo === '404' && !individual && !(escrita && tipo !== 'Especie')) continue;
        if (codigo === '409' && !escrita && metodo !== 'delete') continue;
        if (codigo === '400' && lista && tipo !== 'Racao') continue;
        op.responses[codigo] = { description: descricao, content: json(ref('Erro'), { erro: descricao }) };
      }
      (paths[path] ||= {})[metodo] = op;
    }
  }
  require('./operacoes')(paths);
  return { openapi: '3.0.3', info: { title: 'Casa de Ração', version: '1.0.0',
    description: 'Cadastre espécies e rações. Registre vendas por embalagem ou por peso em gramas.' },
    paths, components: { schemas } };
}
module.exports = contrato;
