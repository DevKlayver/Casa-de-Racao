(function painel(){
'use strict';
const $=s=>document.querySelector(s);
const nav={inicio:['Visão geral','M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z'],caixa:['Caixa','M3 4h2l3 12h11l2-9H6 M9 20h1 M17 20h1'],estoque:['Estoque','M3 7l9-4 9 4-9 4z M3 7v11l9 4 9-4V7 M12 11v11'],especies:['Espécies','M4 20Q3 5 20 3q2 15-13 15 M4 21l11-12'],historico:['Histórico','M5 3h14v18l-3-2-4 2-4-2-3 2z M8 8h8 M8 12h8']};
const icon=d=>`<svg class="sym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
$('#nav').innerHTML=Object.entries(nav).map(([id,[label,d]])=>`<a href="#${id}" data-page="${id}">${icon(d)}${label}</a>`).join('');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(n/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const unidade=p=>p.modalidade==='GRANEL'?'g':'un';
const qtd=(p,n)=>p.modalidade==='GRANEL'&&n>=1000?`${(n/1000).toLocaleString('pt-BR')} kg`:`${n.toLocaleString('pt-BR')} ${unidade(p)}`;
const preco=p=>`${brl(p.precoCentavos)} / ${p.modalidade==='GRANEL'?'kg':'un'}`;
const baixo=p=>p.estoque<=(p.modalidade==='GRANEL'?1000:3);
const badge=p=>`<span class="badge ${!p.estoque?'danger':baixo(p)?'warn':''}">${!p.estoque?'Esgotado':baixo(p)?'Estoque baixo':'Em estoque'}</span>`;
const vazio=t=>`<p class="empty">${esc(t)}</p>`;
const data=s=>new Date(String(s).replace(/^(\d{4}-\d\d-\d\d) (\S+) \+00:00$/,'$1T$2Z'));
const dia=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const quando=s=>data(s).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const state={especies:[],racoes:[],vendas:[],cart:[],chave:null,ready:false};
const filtros={estoque:{q:'',tipo:'',baixo:''},caixa:{q:'',tipo:''},historico:{q:'',de:'',ate:''}};
const pagina=()=>Object.hasOwn(nav,location.hash.slice(1))?location.hash.slice(1):'inicio';
const especie=p=>state.especies.find(e=>e.id===p.especieId)?.nome||'Sem espécie';
const produto=id=>state.racoes.find(p=>p.id===id);
const subtotal=(p,q)=>Math.round(p.precoCentavos*q/(p.modalidade==='GRANEL'?1000:1));
const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
let timer;
function aviso(msg){$('#notice').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',4500)}
async function api(path,method='GET',body){
 if(window.celeiroDemo)return window.celeiroDemo(path,method,body);
 const r=await fetch(path,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 if(r.status===401){sessionStorage.removeItem('celeiro-carrinho-v1');location.replace('/login');throw new Error('Sessão encerrada.');}
 if(!r.ok){let e={};try{e=await r.json()}catch{/* Sem JSON. */}throw new Error(e.erro||`Falha na solicitação (${r.status}).`)}
 return r.status===204?null:r.json();
}
async function atualizar(){
 try{const [especies,racoes,vendas]=await Promise.all(['/especies','/racoes','/vendas'].map(p=>api(p)));
 Object.assign(state,{especies,racoes,vendas:vendas.sort((a,b)=>data(b.criadaEm)-data(a.criadaEm)||b.id-a.id),ready:true});$('#status').textContent='';render()}
 catch(e){$('#status').innerHTML=`${esc(e.message)} <button data-action="reload">Tentar novamente</button>`;if(!state.ready)$('#view').textContent='Não foi possível carregar a loja.'}
}
const head=(t,sub='',acao='')=>`<div class="section-head"><div><h2>${t}</h2>${sub?`<p class="sub">${sub}</p>`:''}</div>${acao}</div>`;
const btn=(a,t,id='',cls='')=>`<button type="button" class="${cls}" data-action="${a}" data-id="${id}">${t}</button>`;
const opts=v=>state.especies.map(e=>`<option value="${e.id}" ${String(e.id)===String(v)?'selected':''}>${esc(e.nome)}</option>`).join('');
const tabela=(ths,rows)=>`<div class="scroll"><table><thead><tr>${ths.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
function barra(k){
 const f=filtros[k];return `<div class="tools"><label>Buscar ração<input type="search" data-filtro="q" value="${esc(f.q)}" placeholder="Nome da ração"></label><label>Espécie<select data-filtro="tipo"><option value="">Todas as espécies</option>${opts(f.tipo)}</select></label>${k==='estoque'?`<label>Disponibilidade<select data-filtro="baixo"><option value="">Todo o estoque</option><option value="baixo" ${f.baixo?'selected':''}>Precisa de reposição</option></select></label>`:''}</div>`;
}
const lista=k=>state.racoes.filter(p=>{const f=filtros[k];return fold(p.nome).includes(fold(f.q))&&(!f.tipo||p.especieId===Number(f.tipo))&&(!f.baixo||baixo(p))});
const linha=(nome,info,valor)=>`<div class="row"><div><strong>${esc(nome)}</strong><small>${esc(info)}</small></div>${valor}</div>`;
function inicio(){
 const dias=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {date:d,valor:0}});
 const grupos=new Map(dias.map(d=>[dia(d.date),d]));for(const v of state.vendas){const g=grupos.get(dia(data(v.criadaEm)));if(g)g.valor+=v.totalCentavos}
 const total=dias.reduce((n,d)=>n+d.valor,0),max=Math.max(1,...dias.map(d=>d.valor));
 const alertas=state.racoes.filter(baixo).sort((a,b)=>(a.estoque!==0)-(b.estoque!==0)||a.nome.localeCompare(b.nome));
 const card=(l,n,s)=>`<article class="card"><div class="label">${l}</div><strong>${n}</strong><small>${s}</small></article>`;
 return `<div class="hero"><div><div class="label">Faturamento · últimos 7 dias</div><div class="money">${brl(total)}</div><small>Hoje &nbsp; ${brl(dias[6].valor)}</small></div><div role="img" aria-label="${esc(dias.map(d=>dia(d.date)+' '+brl(d.valor)).join(', '))}"><div class="bars">${dias.map(d=>`<div class="column" title="${dia(d.date)} · ${brl(d.valor)}"><i class="bar" style="height:${100*d.valor/max}%"></i></div>`).join('')}</div><div class="ticks">${dias.map(d=>`<span>${d.date.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}</span>`).join('')}</div></div></div>
 <div class="cards">${card('Catálogo',state.racoes.length,'rações cadastradas')}${card('Espécies',state.especies.length,'grupos atendidos')}${card('Reposição',alertas.length,'produtos em atenção')}</div>
 <div class="split"><section class="panel">${head('Últimas vendas','',btn('history','Ver todas →','','text-btn'))}${state.vendas.slice(0,4).map(v=>linha(v.nomeRacao,quando(v.criadaEm)+' · '+qtd(v,v.quantidade),`<b>${brl(v.totalCentavos)}</b>`)).join('')||vazio('As vendas registradas no caixa aparecerão aqui.')}</section><section class="panel">${head('Repor estoque','Até 1 kg a granel ou 3 embalagens.')}${alertas.slice(0,4).map(p=>linha(p.nome,qtd(p,p.estoque)+' disponíveis',btn('repor','Repor',p.id,'sm'))).join('')||vazio('Nenhuma ração precisa de reposição.')}</section></div>`;
}
function estoque(){const ps=lista('estoque');return `<section class="panel">${head('Catálogo de rações','',btn('racao','＋ Cadastrar ração','','primary'))}${barra('estoque')}${ps.length?tabela(['Ração / espécie','Preço','Saldo','Situação','Ações'],ps.map(p=>`<tr><td><b>${esc(p.nome)}</b><small class="meta">${esc(especie(p))}</small></td><td>${preco(p)}</td><td>${qtd(p,p.estoque)}</td><td>${badge(p)}</td><td><div class="actions">${btn('repor','Repor',p.id)}${btn('racao','Editar',p.id)}${btn('del-racao','Excluir',p.id)}</div></td></tr>`)):vazio('Nenhuma ração encontrada. Cadastre uma ração ou ajuste os filtros.')}</section>`}
function especies(){return `<section class="panel">${head('Espécies atendidas','',btn('especie','＋ Cadastrar espécie','','primary'))}${state.especies.map(e=>linha(e.nome,state.racoes.filter(p=>p.especieId===e.id).length+' rações vinculadas',`<div class="actions">${btn('especie','Editar',e.id)}${btn('del-especie','Excluir',e.id)}</div>`)).join('')||vazio('Cadastre a primeira espécie para começar o catálogo.')}</section>`}
const totalCarrinho=()=>state.cart.reduce((v,i)=>v+(produto(i.racaoId)?subtotal(produto(i.racaoId),i.quantidade):0),0);
function caixa(){return `<div class="split checkout"><section class="panel">${head('Selecionar rações')}${barra('caixa')}<div class="product-grid">${lista('caixa').map(p=>`<button class="item" data-action="item" data-id="${p.id}" ${p.estoque?'':'disabled'}><span class="tag">${esc(especie(p))} · ${p.modalidade==='GRANEL'?'Granel':'Embalagem'}</span><b>${esc(p.nome)}</b><span class="price">${preco(p)}</span><small class="meta">${qtd(p,p.estoque)} disponíveis</small></button>`).join('')||vazio('Nenhuma ração disponível para esta busca.')}</div></section><section class="panel">${head('Pedido atual')}${state.cart.map(i=>{const p=produto(i.racaoId);return linha(p?.nome||'Ração indisponível',p?qtd(p,i.quantidade)+' · '+brl(subtotal(p,i.quantidade)):'Indisponível',`<div class="actions">${p?btn('item','Alterar',p.id):''}${btn('remover','Retirar',i.racaoId)}</div>`)}).join('')||vazio('Selecione uma ração e informe a quantidade para iniciar o pedido.')}<div class="total"><span>Total</span><span>${brl(totalCarrinho())}</span></div><button class="primary wide" data-action="fechar" ${state.cart.length?'':'disabled'}>Concluir venda</button></section></div>`}
function vendasFiltradas(){const f=filtros.historico;return state.vendas.filter(v=>{const d=dia(data(v.criadaEm));return (!f.de||d>=f.de)&&(!f.ate||d<=f.ate)&&fold(v.nomeRacao).includes(fold(f.q))})}
function historico(){const f=filtros.historico,vs=vendasFiltradas();return `<section class="panel">${head('Movimento de vendas','Um lançamento por item vendido.',btn('csv','Exportar CSV'))}<div class="tools"><label>Buscar ração<input type="search" data-filtro="q" value="${esc(f.q)}"></label><label>De<input type="date" data-filtro="de" value="${esc(f.de)}"></label><label>Até<input type="date" data-filtro="ate" value="${esc(f.ate)}"></label></div><div class="row"><span class="meta">${vs.length} lançamentos</span><b>${brl(vs.reduce((n,v)=>n+v.totalCentavos,0))}</b></div>${vs.length?tabela(['Registro','Data','Ração','Quantidade','Total'],vs.map(v=>`<tr><td>#${v.id}</td><td>${quando(v.criadaEm)}</td><td>${esc(v.nomeRacao)}</td><td>${qtd(v,v.quantidade)}</td><td>${brl(v.totalCentavos)}</td></tr>`)):vazio('Nenhuma venda encontrada neste período.')}</section>`}
function render(){
 const k=pagina();$('#title').textContent=nav[k][0];document.title=nav[k][0]+' · Celeiro';$('#date').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
 document.querySelectorAll('[data-page]').forEach(a=>{if(a.dataset.page===k)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 document.querySelector('header button').hidden=k==='caixa';if(state.ready)$('#view').innerHTML=({inicio,estoque,caixa,especies,historico})[k]();
}

let salvarModal=null,ocupado=false;
const form=$('#form'),dialog=$('#dialog');
function modal(t,html,acao,confirmar='Salvar'){
 $('#modal-title').textContent=t;$('#fields').innerHTML=html;$('#modal-error').textContent='';
 $('#confirm').textContent=confirmar;$('#confirm').hidden=!acao;salvarModal=acao;
 if(!dialog.open)dialog.showModal();
}
const campo=(nome,tipo,label,valor='',attrs='')=>`<label class="entry">${label}<input required name="${nome}" type="${tipo}" value="${esc(valor)}" ${attrs}></label>`;
const selecao=(nome,label,items,attrs='')=>`<label class="entry">${label}<select required name="${nome}" ${attrs}>${items}</select></label>`;
const memoria='celeiro-carrinho-v1';
function gravar(){try{sessionStorage.setItem(memoria,JSON.stringify({cart:state.cart,chave:state.chave}))}catch{/* Sessão sem armazenamento. */}}
try{const salvo=JSON.parse(sessionStorage.getItem(memoria));if(salvo&&Array.isArray(salvo.cart)){state.cart=salvo.cart.filter(i=>Number.isSafeInteger(i?.racaoId)&&Number.isSafeInteger(i.quantidade)&&i.quantidade>0);state.chave=salvo.chave}}catch{/* Primeira sessão. */}
function mudou(){state.chave=null;gravar();render()}
async function persistir(path,method,body,msg){await api(path,method,body);dialog.close();aviso(msg);await atualizar()}
function editarEspecie(id){
 const e=state.especies.find(x=>x.id===id);
 modal(e?'Editar espécie':'Cadastrar espécie',campo('nome','text','Nome da espécie',e?.nome,'maxlength="100"'),d=>persistir(e?'/especies/'+id:'/especies',e?'PUT':'POST',{nome:d.get('nome').trim()},'Espécie salva.'));
}
function editarRacao(id){
 if(!state.especies.length){modal('Cadastre uma espécie',vazio('Toda ração precisa de uma espécie. Cadastre a primeira para continuar.'),()=>editarEspecie(0),'Cadastrar espécie');return}
 const p=produto(id),g=p?.modalidade==='GRANEL';
 modal(p?'Editar ração':'Cadastrar ração',campo('nome','text','Nome da ração',p?.nome,'maxlength="100"')+selecao('especieId','Espécie',opts(p?.especieId))+selecao('modalidade','Tipo de venda',`<option value="EMBALAGEM">Embalagem fechada</option><option value="GRANEL" ${g?'selected':''}>A granel</option>`,p?'disabled':'')+campo('preco','number','Preço em reais por kg ou embalagem',p?(p.precoCentavos/100).toFixed(2):'','step="0.01" min="0.01" max="100000"')+campo('estoque','number','Estoque em gramas ou embalagens',p?.estoque??0,'min="0" max="10000000" step="1"'),d=>persistir(p?'/racoes/'+id:'/racoes',p?'PUT':'POST',{nome:d.get('nome').trim(),especieId:Number(d.get('especieId')),modalidade:p?.modalidade||d.get('modalidade'),precoCentavos:Math.round(Number(d.get('preco'))*100),estoque:Number(d.get('estoque'))},'Ração salva.'));
}
function editarQuantidade(id,repor){
 const p=produto(id),i=state.cart.find(i=>i.racaoId===id);
 modal(repor?'Repor estoque':'Quantidade do item',`<p class="sub">${esc(p.nome)} · ${preco(p)} · saldo ${qtd(p,p.estoque)}</p>`+campo('quantidade','number',`Quantidade em ${p.modalidade==='GRANEL'?'gramas':'embalagens'}`,repor?'':i?.quantidade??(p.modalidade==='GRANEL'?Math.min(100,p.estoque):1),`min="1" step="1" max="${repor?10000000-p.estoque:p.estoque}"`),async d=>{
 const n=Number(d.get('quantidade'));
 if(repor)return persistir('/racoes/'+id+'/reposicoes','POST',{quantidade:n},'Estoque atualizado.');
 if(subtotal(p,n)<1)throw new Error('O subtotal precisa atingir um centavo.');
 if(i)i.quantidade=n;else{if(state.cart.length>=50)throw new Error('Limite de 50 produtos por pedido.');state.cart.push({racaoId:id,quantidade:n})}
 mudou();dialog.close();aviso('Pedido atualizado.');
 },repor?'Confirmar entrada':'Salvar no pedido');
}
function recibo(r){
 const html=`<article class="receipt"><p class="sub">${quando(r.criadaEm)} · Pedido ${esc(r.chave.slice(0,8))}</p>${r.itens.map(v=>linha(v.nomeRacao,qtd(v,v.quantidade)+' · '+preco(v),`<b>${brl(v.totalCentavos)}</b>`)).join('')}<div class="total"><span>Total</span><b>${brl(r.totalCentavos)}</b></div></article>`;
 $('#print').innerHTML='<h1>Celeiro</h1><h2>Comprovante de venda</h2>'+html;modal('Venda concluída',html+btn('imprimir','Imprimir comprovante'),null);
}
function finalizar(){
 if(!state.cart.length)return;
 modal('Concluir venda',`<p class="sub">Confira os itens antes de registrar a saída.</p>${state.cart.map(i=>{const p=produto(i.racaoId);return p?linha(p.nome,qtd(p,i.quantidade),brl(subtotal(p,i.quantidade))):vazio('Item indisponível')}).join('')}<div class="total"><span>Total estimado</span><b>${brl(totalCarrinho())}</b></div>`,async()=>{
 state.chave=state.chave||crypto.randomUUID();gravar();
 const r=await api('/pedidos','POST',{chave:state.chave,itens:state.cart});
 state.cart=[];mudou();recibo(r);await atualizar();
 },'Registrar venda');
}
function csv(){
 const linhas=[['Registro','Data','Ração','Modalidade','Quantidade','Unidade','Total (R$)'],...vendasFiltradas().map(v=>[v.id,data(v.criadaEm).toLocaleString('pt-BR'),v.nomeRacao,v.modalidade,v.quantidade,unidade(v),(v.totalCentavos/100).toFixed(2).replace('.',',')])];
 const cel=v=>{let s=String(v);if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
 const url=URL.createObjectURL(new Blob(['\uFEFF'+linhas.map(l=>l.map(cel).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='vendas-'+dia(new Date())+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(ocupado||!salvarModal)return;ocupado=true;$('#confirm').disabled=true;
 try{await salvarModal(new FormData(form))}catch(err){$('#modal-error').textContent=err.message}finally{ocupado=false;$('#confirm').disabled=false}
});
dialog.addEventListener('cancel',e=>{if(ocupado)e.preventDefault()});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||ocupado)return;
 if(b.hasAttribute('data-close')){dialog.close();return}
 if(b.dataset.go){location.hash=b.dataset.go;return}
 const id=Number(b.dataset.id);
 switch(b.dataset.action){
 case 'reload': atualizar();break;
 case 'history':location.hash='historico';break;
 case 'especie':editarEspecie(id);break;
 case 'racao':editarRacao(id);break;
 case 'repor':editarQuantidade(id,true);break;
 case 'item':editarQuantidade(id,false);break;
 case 'remover':state.cart=state.cart.filter(i=>i.racaoId!==id);mudou();break;
 case 'fechar':finalizar();break;
 case 'csv':csv();break;
 case 'imprimir':window.print();break;
 case 'del-especie':case 'del-racao':{
 const tipo=b.dataset.action==='del-especie'?'especies':'racoes';const reg=state[tipo].find(x=>x.id===id);
 modal('Excluir cadastro',`<p>Excluir <strong>${esc(reg.nome)}</strong> do cadastro da loja?</p>`,()=>persistir('/'+tipo+'/'+id,'DELETE',undefined,'Cadastro excluído.'),'Excluir');break;
 }
 }
});
document.addEventListener('input',e=>{
 const k=e.target.dataset.filtro;if(!k)return;const cursor=e.target.type==='search'?e.target.selectionStart:null;
 filtros[pagina()][k]=e.target.value;render();const novo=document.querySelector(`[data-filtro="${k}"]`);novo.focus();if(cursor!==null)novo.setSelectionRange(cursor,cursor);
});
$('#sair').addEventListener('click',async()=>{
 try{
   if(!window.sairDaPrevia)await api('/auth/logout','POST');
   sessionStorage.removeItem(memoria);
   if(window.sairDaPrevia)window.sairDaPrevia();else location.replace('/login');
 }catch(e){aviso(e.message)}
});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('hashchange',render);render();atualizar();
})();
