(() => {
  const config = window.configAcessoPrevia;
  const key = 'celeiro-demo-sessao-v1';
  const autenticado = () => Number(sessionStorage.getItem(key)) > Date.now();
  const atualizar = () => document.body.classList.toggle('bloqueado', !autenticado());
  const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
  window.entrarNaPrevia = async ({ usuario, senha }) => {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
    const salt = Uint8Array.from(config.salt.match(/../g), h => parseInt(h, 16));
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:config.iteracoes,hash:'SHA-256'},material,256);
    if (hex(bits)!==config.hash || usuario!==config.usuario) throw new Error('Usuário ou senha incorretos.');
    sessionStorage.setItem(key, String(Date.now() + 8*3600000));
    location.reload();
  };
  window.sairDaPrevia = () => {sessionStorage.removeItem(key);location.reload();};
  const api = window.celeiroDemo;
  window.celeiroDemo = (...args) => {
    atualizar();
    if (!autenticado()) throw new Error('Entre com sua conta de administrador.');
    return api(...args);
  };
  atualizar();
  setInterval(()=>{ if(!autenticado()&&!document.body.classList.contains('bloqueado')) location.reload(); },10000);
})();
