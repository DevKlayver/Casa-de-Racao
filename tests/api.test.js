const { clienteLocal } = require('./cliente-local');
const { criarApp } = require('../src/app');
const { criarLoja } = require('../src/application/loja');
const { abrirBanco } = require('../src/infrastructure/database');
let banco, api, fechar;
beforeEach(async () => {
  banco = abrirBanco(':memory:');
  await banco.db.sync();
  ({ api, fechar } = await clienteLocal(criarApp(criarLoja(banco.dados, banco.transacao), { senha: 'teste-local' })));
  await api.post('/auth/login').send({ usuario: 'admin', senha: 'teste-local' }).expect(200);
});
afterEach(async () => { if (fechar) await fechar(); await banco.db.close(); });
const produto = { nome: 'Ração para tilápias', especieId: 1, modalidade: 'GRANEL', precoCentavos: 1990, estoque: 500 };
test('fluxo HTTP de cadastro, filtragem, venda e proteção de histórico', async () => {
  await api.post('/especies').send({ nome: 'Peixes' }).expect(201);
  await api.post('/especies').send({ nome: 'Peixes' }).expect(409);
  await api.get('/especies/1').expect(200);
  await api.put('/especies/1').send({ nome: 'Peixes de cultivo' }).expect(200);
  await api.post('/racoes').send(produto).expect(201);
  await api.get('/racoes?especieId=2').expect(200, []);
  await api.put('/racoes/1').send({ ...produto, estoque: 1000 }).expect(200);
  await api.delete('/especies/1').expect(409);
  const resposta = await api.post('/vendas').send({ racaoId: 1, quantidade: 250 }).expect(201);
  expect(resposta.body.totalCentavos).toBe(498);
  expect((await api.get('/racoes/1')).body.estoque).toBe(750);
  await api.get('/vendas/1').expect(200);
  expect((await api.get('/vendas')).body).toHaveLength(1);
  await api.post('/vendas').send({ racaoId: 1, quantidade: 751 }).expect(409);
  await api.delete('/racoes/1').expect(409);
});
test('CRUD e validação retornam os status esperados', async () => {
  await api.post('/especies').send({ nome: '  ' }).expect(400);
  await api.get('/especies/abc').expect(400);
  await api.post('/racoes').send(produto).expect(404);
  await api.post('/especies').send({ nome: 'Peixes' }).expect(201);
  await api.post('/racoes').send(produto).expect(201);
  await api.delete('/racoes/1').expect(204);
  await api.delete('/especies/1').expect(204);
  await api.get('/especies').expect(200, []);
  await api.get('/especies/1').expect(404);
  await api.get('/api-docs/').expect(200, /Swagger UI/i);
  await api.get('/inexistente').expect(404);
});
test('falha ao gravar venda desfaz a baixa do estoque', async () => {
  await api.post('/especies').send({ nome: 'Peixes' }).expect(201);
  await api.post('/racoes').send(produto).expect(201);
  banco.db.models.vendas.addHook('beforeCreate', () => { throw new Error('Falha simulada'); });
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await api.post('/vendas').send({ racaoId: 1, quantidade: 250 }).expect(500);
    expect((await api.get('/racoes/1')).body.estoque).toBe(500);
    await api.get('/vendas').expect(200, []);
  } finally { log.mockRestore(); }
});
