const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { criarApp } = require('../src/app');
test('login e logout protegem painel, dados, escrita e Swagger', async () => {
  const nome = 'celeiro-' + randomUUID();
  const socketPath = process.platform === 'win32' ? '\\\\.\\pipe\\' + nome : path.join(os.tmpdir(),nome);
  const servidor = http.createServer(criarApp({ listar: async () => [] }, { senha: 'opcao-de-teste' }));
  await new Promise((resolve,reject)=>servidor.once('error',reject).listen(socketPath,resolve));
  const requisitar = (url, method = 'GET', dados, cookie) => new Promise((resolve,reject) => {
    const headers = { 'Content-Type':'application/json' };
    if(cookie)headers.Cookie=cookie;
    const req = http.request({ socketPath,path:url,method,headers,agent:false }, res=>{
      res.resume();res.on('end',()=>resolve(res));
    });
    req.on('error',reject);req.end(dados && JSON.stringify(dados));
  });
  try {
    expect((await requisitar('/')).headers.location).toBe('/login');
    expect((await requisitar('/api-docs/')).statusCode).toBe(302);
    expect((await requisitar('/racoes')).statusCode).toBe(401);
    expect((await requisitar('/pedidos','POST',{})).statusCode).toBe(401);
    expect((await requisitar('/auth/login','POST',{usuario:'admin',senha:'errada'})).statusCode).toBe(401);
    const resposta=await requisitar('/auth/login','POST',{usuario:'admin',senha:'opcao-de-teste'});
    expect(resposta.statusCode).toBe(200);
    const cabecalho=resposta.headers['set-cookie'][0];
    expect(cabecalho).toContain('HttpOnly');
    const cookie=cabecalho.split(';')[0];
    expect((await requisitar('/racoes','GET',null,cookie)).statusCode).toBe(200);
    expect((await requisitar('/','GET',null,cookie)).statusCode).toBe(200);
    expect((await requisitar('/auth/logout','POST',null,cookie)).statusCode).toBe(204);
    expect((await requisitar('/racoes','GET',null,cookie)).statusCode).toBe(401);
  } finally { await new Promise(resolve=>servidor.close(resolve)); }
}, 20000);
