const { clienteLocal } = require('./cliente-local');
const { abrirBanco } = require('../src/infrastructure/database');
const { criarLoja } = require('../src/application/loja');
const { criarApp } = require('../src/app');
test('carrinho atômico, reposição e repetição segura do pedido', async () => {
  const banco = abrirBanco(':memory:');
  let cliente;
  try {
    await banco.db.sync();
    cliente = await clienteLocal(criarApp(criarLoja(banco.dados, banco.transacao), { senha: 'teste-local' }));
    const { api } = cliente;
    await api.post('/auth/login').send({ usuario: 'admin', senha: 'teste-local' }).expect(200);
    await api.get('/').expect(200,/Celeiro/);
    await api.post('/especies').send({nome:'Peixes'}).expect(201);
    for (const nome of ['A','B']) await api.post('/racoes').send({
      nome, especieId:1, modalidade:'EMBALAGEM',precoCentavos:500,estoque:2,
    }).expect(201);
    const pedido = {chave:'8c6a73e8-7aa4-4180-ba80-a8f2ebc1302e',itens:[
      {racaoId:1,quantidade:1},{racaoId:2,quantidade:3},
    ]};
    await api.post('/pedidos').send(pedido).expect(409);
    expect((await api.get('/racoes/1')).body.estoque).toBe(2);
    await api.get('/vendas').expect(200,[]);
    await api.post('/racoes/2/reposicoes').send({quantidade:1}).expect(200);
    const venda=await api.post('/pedidos').send(pedido).expect(200);
    expect(venda.body.totalCentavos).toBe(2000);
    await api.post('/pedidos').send(pedido).expect(200,venda.body);
    expect((await api.get('/vendas')).body.length).toBe(2);
    pedido.itens[0].quantidade=2;
    await api.post('/pedidos').send(pedido).expect(409);
  } finally { if (cliente) await cliente.fechar(); await banco.db.close(); }
});
