const { test: caso } = process.env.JEST_WORKER_ID ? global : require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
function abrirPrevia() {
  const arquivos = new Map();
  const contexto = { window: {}, navigator: {}, structuredClone, sessionStorage: {
    getItem: k => arquivos.get(k), setItem:(k,v) => arquivos.set(k,v),
  }};
  const html = fs.readFileSync(path.join(__dirname,'../ABRIR-DEMO.html'),'utf8');
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1], contexto);
  return contexto.window.celeiroDemo;
}
caso('carrinho com granel e embalagem, comprovante e repetição segura',async()=>{
  const api=abrirPrevia();
  const pedido={chave:'00945bc8-c72a-40e2-84ed-638727c76d93',itens:[
    {racaoId:3,quantidade:250},{racaoId:1,quantidade:2},
  ]};
  const antes=(await api('/vendas','GET')).length;
  const r=await api('/pedidos','POST',pedido);
  assert.equal(r.totalCentavos,18478);
  assert.equal((await api('/pedidos','POST',pedido)).chave,r.chave);
  assert.equal((await api('/vendas','GET')).length,antes+2);
  assert.equal((await api('/racoes','GET')).find(x=>x.id===3).estoque,670);
  pedido.itens[0].quantidade=300;
  await assert.rejects(api('/pedidos','POST',pedido),/Chave/);
});
caso('falha no último item desfaz os anteriores e reposição soma ao saldo',async()=>{
  const api=abrirPrevia();
  const antes=(await api('/vendas','GET')).length;
  await assert.rejects(api('/pedidos','POST',{chave:'z',itens:[
    {racaoId:3,quantidade:200},{racaoId:6,quantidade:1},
  ]}),/insuficiente/);
  assert.equal((await api('/vendas','GET')).length,antes);
  assert.equal((await api('/racoes','GET')).find(x=>x.id===3).estoque,920);
  assert.equal((await api('/racoes/3/reposicoes','POST',{quantidade:1000})).estoque,1920);
});
