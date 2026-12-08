const fs = require('node:fs');
const path = require('node:path');
const raiz = path.resolve(__dirname,'..');
const ler = p=>fs.readFileSync(path.join(raiz,p),'utf8');
const modulos = new Map();
function incluir(nome) {
  if(modulos.has(nome))return;
  const codigo=ler(nome+'.js').replace(/require\('([^']+)'\)/g,(original,alvo)=>{
    const destino=path.posix.normalize(path.posix.join(path.posix.dirname(nome),alvo));
    incluir(destino);
    return 'require('+JSON.stringify(destino)+')';
  });
  modulos.set(nome,codigo);
}
incluir('scripts/loja-navegador');
const fontes=[...modulos].map(([nome,c])=>JSON.stringify(nome)+':function(require,module){\n'+c+'\n}').join(',\n');
const bundle='(function(){const mods={'+fontes+'};const cache={};function carregar(n){if(!cache[n]){cache[n]={exports:{}};mods[n](carregar,cache[n]);}return cache[n].exports;}carregar("scripts/loja-navegador");})();';
const html=ler('public/index.html')
  .replace('<link rel="stylesheet" href="/estilo.css">',()=>'<style>'+ler('public/estilo.css')+'</style>')
  .replace('<script defer src="/painel.js"></script>','')
  .replace(/<a class="docs"[^>]*>[^<]*<\/a>/,'<small class="docs">Demonstração · dados locais</small>')
  .replace('<body>',()=>'<body class="previa bloqueado">'+ler('public/login.html').match(/<section id="acesso"[\s\S]*?<\/section>/)[0])
  .replace('</body>',()=>'<script>'+bundle+'</script><script>window.configAcessoPrevia='+ler('src/infrastructure/admin-inicial.json')+';'+ler('scripts/acesso-previa.js')+'</script><script>'+ler('public/login.js')+'</script><script>'+ler('public/painel.js')+'</script></body>');
fs.writeFileSync(path.join(raiz,'ABRIR-DEMO.html'),html);
