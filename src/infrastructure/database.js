const { Sequelize, DataTypes, Transaction } = require('sequelize');
const { repositorios } = require('./repositorios');

function abrirBanco(storage) {
  const db = new Sequelize({ dialect: 'sqlite', storage, logging: false });
  const opcoes = { timestamps: false, freezeTableName: true };
  const inteiro = () => ({ type: DataTypes.INTEGER, allowNull: false });
  const texto = () => ({ type: DataTypes.STRING, allowNull: false });
  const especies = db.define('especies', { nome: { ...texto(), unique: true } }, opcoes);
  const racoes = db.define('racoes', {
    nome: texto(), especieId: inteiro(), modalidade: texto(), precoCentavos: inteiro(), estoque: inteiro(),
  }, opcoes);
  const vendas = db.define('vendas', {
    racaoId: inteiro(), nomeRacao: texto(), modalidade: texto(), precoCentavos: inteiro(),
    quantidade: inteiro(), totalCentavos: inteiro(),
    criadaEm: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  }, opcoes);
  racoes.belongsTo(especies, { foreignKey: 'especieId', onDelete: 'RESTRICT' });
  vendas.belongsTo(racoes, { foreignKey: 'racaoId', onDelete: 'RESTRICT' });
  const pedidos = db.define('pedidos', {
    chave: { ...texto(), unique: true },
    assinatura: { type: DataTypes.TEXT, allowNull: false },
    comprovante: { type: DataTypes.TEXT, allowNull: false },
  }, opcoes);
  const modelos = { especies, racoes, vendas, pedidos };
  const transacao = (trabalho) => db.transaction({ type: Transaction.TYPES.IMMEDIATE },
    (tx) => trabalho(repositorios(modelos, tx)));
  return { db, dados: repositorios(modelos), transacao };
}
// A primeira versão compartilhou descritores mutáveis entre colunas.
// Só arquivamos tabelas vazias com a assinatura exata daquela versão.
async function prepararBanco(db) {
  const formatosAntigos = {
    vendas: ['id', 'especieId', 'nome', 'criadaEm'],
    racoes: ['id', 'nome', 'especieId'],
    pedidos: ['id', 'nome', 'assinatura', 'comprovante'],
  };
  await db.transaction({ type: Transaction.TYPES.IMMEDIATE }, async (transaction) => {
    const opcoes = { transaction, type: Sequelize.QueryTypes.SELECT };
    for (const [tabela, formato] of Object.entries(formatosAntigos)) {
      const colunas = await db.query('PRAGMA table_info(' + tabela + ')', opcoes);
      if (colunas.length !== formato.length || !formato.every(c => colunas.some(x => x.name === c))) continue;
      const [registro] = await db.query('SELECT COUNT(*) AS total FROM ' + tabela, opcoes);
      if (registro.total > 0) throw new Error('A tabela antiga ' + tabela + ' contém dados e precisa de migração assistida.');
      await db.query('ALTER TABLE ' + tabela + ' RENAME TO ' + tabela + '_legado_v1', { transaction });
    }
    await db.sync({ transaction });
  });
}
module.exports = { abrirBanco, prepararBanco };
