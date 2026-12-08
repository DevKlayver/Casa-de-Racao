const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const request = require('supertest');

// Supertest exercita o Express via socket local, inclusive sem permissão para abrir portas TCP.
async function clienteLocal(app) {
  const nome = 'celeiro-' + randomUUID();
  const socket = process.platform === 'win32' ? '\\\\.\\pipe\\' + nome : path.join(os.tmpdir(),nome);
  const servidor = http.createServer(app);
  await new Promise((resolve,reject) => servidor.once('error',reject).listen(socket,resolve));
  const transporte = new http.Agent();
  transporte.createConnection = () => net.createConnection(socket);
  const api = request.agent('http://localhost').use(req => req.agent(transporte));
  const fechar = () => {
    transporte.destroy();
    return new Promise(resolve => servidor.close(resolve));
  };
  return { api, fechar };
}
module.exports = { clienteLocal };
