// Adaptador exclusivo da demonstração em arquivo. A API Express utiliza SQLite.
const { criarLoja } = require('../src/application/loja');
const { popular } = require('./dados-demo');
const storageKey = 'celeiro-dados-demo-v1';
let memoria;
let fila = Promise.resolve();
function carregar() {
  let salvo;
  try { salvo = sessionStorage.getItem(storageKey); } catch { /* Sessão sem armazenamento. */ }
  return salvo ? JSON.parse(salvo) : structuredClone(memoria || {
    especies: [], racoes: [], vendas: [], pedidos: [], sequencias: {},
  });
}
function repositorios(banco) {
  const map = {};
  for (const tipo of ['especies','racoes','vendas','pedidos']) {
    const rows = banco[tipo];
    const listar = (filtro={}) => rows.filter(x=>Object.entries(filtro).every(([k,v])=>x[k]===v));
    function unico(d,id) {
      if(tipo==='especies' && rows.some(x=>x.nome===d.nome && x.id!==id)) throw new Error('Nome já cadastrado.');
    }
    map[tipo] = {
      listar, contar:f=>listar(f).length, buscar:id=>rows.find(x=>x.id===id),
      criar:d=>{unico(d);const id=(banco.sequencias[tipo]||0)+1;banco.sequencias[tipo]=id;
        const r={id,...d};if(tipo==='vendas')r.criadaEm=new Date(r.criadaEm||Date.now()).toISOString();rows.push(r);return r;},
      atualizar:(id,d)=>{unico(d,id);return Object.assign(rows.find(x=>x.id===id),d);},
      excluir:id=>{const i=rows.findIndex(x=>x.id===id);if(i>=0)rows.splice(i,1);},
    };
  }
  return map;
}
async function alterar(acao) {
  async function executar(){
    const db=carregar();
    const result=await acao(repositorios(db));
    try{sessionStorage.setItem(storageKey,JSON.stringify(db));}
    catch(err){if(err.name!=='SecurityError')throw err;}
    memoria=db;
    return result;
  }
  const tarefa = fila.then(executar);
  fila = tarefa.catch(() => {});
  return tarefa;
}
const pronto=alterar(popular);
window.celeiroDemo=async (path,metodo,body)=>{
  await pronto;
  const [,tipo,chave,sub]=path.split('/');
  const id=Number(chave);
  const loja=criarLoja(repositorios(carregar()),alterar);
  if(metodo==='GET')return loja.listar(tipo);
  if(tipo==='pedidos')return loja.fechar(body);
  if(sub==='reposicoes')return loja.repor(id,body.quantidade);
  if(metodo==='DELETE')return loja.excluir(tipo,id);
  return loja.salvar(tipo,body,id||undefined);
};
