const { randomBytes, pbkdf2, pbkdf2Sync, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const derivar = promisify(pbkdf2);
const inicial = require('../infrastructure/admin-inicial.json');
const { z } = require('zod');
const credenciais = z.object({ usuario: z.string().min(1).max(80), senha: z.string().min(1).max(256) }).strict();
const oitoHoras = 8 * 60 * 60 * 1000;

function criarAcesso({ senha = process.env.CELEIRO_ADMIN_SENHA, demo = false } = {}) {
  const salt = Buffer.from(inicial.salt, 'hex');
  const hash = senha ? pbkdf2Sync(senha, salt, inicial.iteracoes, 32, 'sha256') : Buffer.from(inicial.hash, 'hex');
  const sessoes = new Map();
  const falhas = new Map();
  const nome = demo ? 'celeiro_demo_sid' : 'celeiro_sid';
  const cookie = (req) => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/' });
  const chave = (req) => {
    const token = (req.headers.cookie || '').split(';').map(v => v.trim()).find(v => v.startsWith(nome + '='))?.slice(nome.length + 1);
    return token && createHash('sha256').update(token).digest('hex');
  };
  function ativa(req) { return (sessoes.get(chave(req)) || 0) > Date.now(); }
  async function entrar(req, res) {
    if (!req.is('application/json')) return res.status(415).json({ erro: 'Envie dados em JSON.' });
    const dados = credenciais.parse(req.body);
    const agora = Date.now();
    for (const [id, fim] of sessoes) if (fim <= agora) sessoes.delete(id);
    for (const [ip, limite] of falhas) if (limite.fim <= agora) falhas.delete(ip);
    const ip = req.ip;
    const limite = falhas.get(ip) || { total: 0, fim: agora + 60000 };
    if (limite.total >= 8) return res.status(429).set('Retry-After', String(Math.ceil((limite.fim-agora)/1000))).json({ erro: 'Muitas tentativas. Aguarde um minuto.' });
    limite.total++;
    falhas.set(ip, limite);
    const candidato = await derivar(dados.senha, salt, inicial.iteracoes, 32, 'sha256');
    if (!timingSafeEqual(hash, candidato) || dados.usuario !== inicial.usuario)
      return res.status(401).json({ erro: 'Usuário ou senha incorretos.' });
    falhas.delete(ip);
    sessoes.delete(chave(req));
    const token = randomBytes(32).toString('hex');
    sessoes.set(createHash('sha256').update(token).digest('hex'), agora + oitoHoras);
    res.cookie(nome, token, { ...cookie(req), maxAge: oitoHoras }).json({ usuario: inicial.usuario });
  }
  function sair(req, res) {
    sessoes.delete(chave(req));
    return res.clearCookie(nome, cookie(req)).sendStatus(204);
  }
  function proteger(req, res, next) {
    if (ativa(req)) return next();
    if (req.method === 'GET' && (['/', '/index.html'].includes(req.path) || req.path.startsWith('/api-docs')))
      return res.redirect('/login' + (req.path.startsWith('/api-docs') ? '?destino=docs' : ''));
    return res.status(401).json({ erro: 'Entre com sua conta de administrador.' });
  }
  return { entrar, sair, proteger };
}
module.exports = { criarAcesso };
