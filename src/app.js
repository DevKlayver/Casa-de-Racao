const express = require('express');
const path = require('node:path');
const swagger = require('swagger-ui-express');
const rotas = require('./interfaces/rotas');
const erros = require('./interfaces/erros');
const { criarAcesso } = require('./interfaces/acesso');
function criarApp(loja, opcoes) {
  const app = express();
  const acesso = criarAcesso(opcoes);
  const pasta = path.join(__dirname, '../public');
  app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(express.json());
  app.get('/login', (req, res) => res.sendFile(path.join(pasta, 'login.html')));
  for (const arquivo of ['login.js', 'estilo.css'])
    app.get('/' + arquivo, (req, res) => res.sendFile(path.join(pasta, arquivo)));
  app.post('/auth/login', (req, res, next) => acesso.entrar(req, res).catch(next));
  app.use(acesso.proteger);
  app.post('/auth/logout', acesso.sair);
  app.use('/api-docs', swagger.serve, swagger.setup(require('../swagger.json')));
  app.use(express.static(pasta));
  app.use(rotas(loja));
  app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
  app.use(erros);
  return app;
}
module.exports = { criarApp };
