const { test: caso } = process.env.JEST_WORKER_ID ? global : require('node:test');
const assert = require('node:assert/strict');
const { criarLoja } = require('../src/application/loja');

// Stubs em memória: o caso de uso depende do contrato, sem SQLite ou Express.
function repositorio() {
  const itens = new Map();
  let ultimoId = 0;
  const listar = async (filtro = {}) => [...itens.values()].filter((item) =>
    Object.entries(filtro).every(([k, v]) => item[k] === v));
  return {
    listar, buscar: async (id) => itens.get(id),
    contar: async (filtro) => (await listar(filtro)).length,
    criar: async (dados) => {
      const item = { id: ++ultimoId, ...dados }; itens.set(item.id, item); return item;
    },
    atualizar: async (id, dados) => {
      const item = { ...itens.get(id), ...dados }; itens.set(id, item); return item;
    },
    excluir: async (id) => itens.delete(id),
  };
}
async function preparar(modalidade = 'GRANEL') {
  const dados = { racoes: repositorio(), vendas: repositorio(), especies: repositorio() };
  const loja = criarLoja(dados, (trabalho) => trabalho(dados));
  await loja.salvar('especies', { nome: ' Aves ' });
  const produto = { nome: 'Mistura', especieId: 1, modalidade, precoCentavos: 1990, estoque: 1000 };
  await loja.salvar('racoes', produto);
  return { loja, produto };
}
caso('venda a granel preserva preço da venda e baixa o peso exato', async () => {
  const { loja, produto } = await preparar();
  const venda = await loja.vender({ racaoId: 1, quantidade: 250 });
  assert.equal(venda.totalCentavos, 498);
  assert.equal((await loja.buscar('racoes', 1)).estoque, 750);
  await loja.salvar('racoes', { ...produto, precoCentavos: 2100, estoque: 750 }, 1);
  assert.equal((await loja.buscar('vendas', 1)).precoCentavos, 1990);
});
caso('duas embalagens são cobradas pelo preço unitário', async () => {
  const { loja } = await preparar('EMBALAGEM');
  assert.equal((await loja.vender({ racaoId: 1, quantidade: 2 })).totalCentavos, 3980);
});
caso('estoque insuficiente ou quantidade inválida preservam saldo e histórico', async () => {
  const { loja } = await preparar();
  for (const quantidade of [0, -1, 1.5, 1001]) await assert.rejects(loja.vender({ racaoId: 1, quantidade }));
  assert.equal((await loja.buscar('racoes', 1)).estoque, 1000);
  assert.deepEqual(await loja.listar('vendas'), []);
});
caso('espécie vinculada e ração vendida ficam protegidas', async () => {
  const { loja } = await preparar();
  await assert.rejects(loja.excluir('especies', 1), { status: 409 });
  await loja.vender({ racaoId: 1, quantidade: 1000 });
  await assert.rejects(loja.excluir('racoes', 1), { status: 409 });
});
caso('cadastro permite renomear e excluir registros livres', async () => {
  const { loja } = await preparar();
  assert.equal((await loja.buscar('especies', 1)).nome, 'Aves');
  await loja.salvar('especies', { nome: 'Peixes' }, 1);
  assert.equal((await loja.listar('especies'))[0].nome, 'Peixes');
  await loja.excluir('racoes', 1);
  await loja.excluir('especies', 1);
  await assert.rejects(loja.buscar('especies', 1), { status: 404 });
});
caso('bloqueia espécie inexistente e mudança de unidade', async () => {
  const { loja, produto } = await preparar();
  await assert.rejects(loja.salvar('racoes', { ...produto, especieId: 8 }), { status: 404 });
  await assert.rejects(loja.salvar('racoes', { ...produto, modalidade: 'EMBALAGEM' }, 1), { status: 409 });
});
caso('venda abaixo de um centavo é recusada', async () => {
  const { loja, produto } = await preparar();
  await loja.salvar('racoes', { ...produto, precoCentavos: 1 }, 1);
  await assert.rejects(loja.vender({ racaoId: 1, quantidade: 1 }), { status: 400 });
});
