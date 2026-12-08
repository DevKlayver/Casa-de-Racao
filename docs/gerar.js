const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const autogen = require('swagger-autogen')({ openapi: '3.0.3' });
const contrato = require('./contrato');
async function gerar() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'racoes-swagger-'));
  try {
    const saida = path.join(pasta, 'rotas.json');
    const spec = contrato();
    const resultado = await autogen(saida, [path.resolve(__dirname, '../src/interfaces/rotas.js')], { info: spec.info });
    if (!resultado.success) throw new Error('Falha ao identificar rotas.');
    const detectado = JSON.parse(fs.readFileSync(saida, 'utf8'));
    const operacoes = (paths) => Object.entries(paths).flatMap(([p, methods]) =>
      Object.keys(methods).map((m) => m + ' ' + p)).sort().join('\n');
    if (operacoes(detectado.paths) !== operacoes(spec.paths)) throw new Error('Rotas e contrato divergentes.');
    require('./autenticacao')(spec);
    fs.writeFileSync(path.resolve(__dirname, '../swagger.json'), JSON.stringify({ ...spec, paths:
      Object.fromEntries(Object.keys(spec.paths).map((p) => [p, spec.paths[p]])) }, null, 2) + '\n');
  } finally { fs.rmSync(pasta, { recursive: true, force: true }); }
}
gerar().catch((err) => { console.error(err); process.exitCode = 1; });
