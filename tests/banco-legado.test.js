const { abrirBanco, prepararBanco } = require('../src/infrastructure/database');
const { popular } = require('../scripts/dados-demo');

test('recupera o esquema vazio da primeira versão e reinicia sem duplicar a demonstração', async () => {
  const banco = abrirBanco(':memory:');
  try {
    await banco.db.query('CREATE TABLE especies (id INTEGER PRIMARY KEY, nome TEXT NOT NULL UNIQUE)');
    await banco.db.query('CREATE TABLE racoes (id INTEGER PRIMARY KEY, nome TEXT NOT NULL, especieId INTEGER NOT NULL REFERENCES especies(id))');
    await banco.db.query('CREATE TABLE vendas (id INTEGER PRIMARY KEY, especieId INTEGER, nome TEXT, criadaEm DATETIME)');
    await banco.db.query('CREATE TABLE pedidos (id INTEGER PRIMARY KEY, nome TEXT, assinatura TEXT, comprovante TEXT)');
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      await prepararBanco(banco.db);
      await banco.transacao(popular);
      expect(await banco.dados.racoes.contar({})).toBe(6);
      expect(await banco.dados.vendas.contar({})).toBe(28);
      expect(await banco.dados.racoes.buscar(3)).toMatchObject({
        especieId: 3, modalidade: 'GRANEL', estoque: 920, precoCentavos: 1990,
      });
      expect(await banco.db.query('PRAGMA foreign_key_check', { type: 'SELECT' })).toEqual([]);
    }
  } finally { await banco.db.close(); }
});
