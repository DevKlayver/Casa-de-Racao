require('dotenv').config();
const path = require('node:path');
const { abrirBanco, prepararBanco } = require('../src/infrastructure/database');
const { criarLoja } = require('../src/application/loja');
const { criarApp } = require('../src/app');
async function iniciar() {
  const banco = abrirBanco(path.join(__dirname, '../demonstracao.sqlite'));
  await prepararBanco(banco.db);
  await banco.transacao(require('./dados-demo').popular);
  criarApp(criarLoja(banco.dados,banco.transacao), { demo: true }).listen(3001,'127.0.0.1',()=>console.log('Loja de demonstração: http://localhost:3001'));
}
iniciar().catch(err=>{console.error(err);process.exitCode=1;});
