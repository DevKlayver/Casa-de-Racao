require('dotenv').config();
const { abrirBanco, prepararBanco } = require('./infrastructure/database');
const { criarLoja } = require('./application/loja');
const { criarApp } = require('./app');
async function iniciar() {
  const { db, dados, transacao } = abrirBanco(process.env.SQLITE_PATH || 'loja.sqlite');
  await prepararBanco(db);
  const porta = Number(process.env.PORT || 3000);
  criarApp(criarLoja(dados, transacao)).listen(porta, '127.0.0.1', () => {
    console.log('Casa de Ração: http://localhost:' + porta);
  });
}
iniciar().catch((erro) => { console.error(erro); process.exitCode = 1; });
