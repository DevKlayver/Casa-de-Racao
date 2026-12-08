(() => {
  const form = document.getElementById('entrar');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const botao = form.querySelector('button');
    const erro = document.getElementById('login-erro');
    erro.textContent = '';
    botao.disabled = true;
    try {
      const dados = Object.fromEntries(new FormData(form));
      if (window.entrarNaPrevia) {
        await window.entrarNaPrevia(dados);
      } else {
        const resposta = await fetch('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
        if (!resposta.ok) throw new Error((await resposta.json()).erro || 'Falha ao entrar.');
        location.replace(new URLSearchParams(location.search).get('destino') === 'docs' ? '/api-docs/' : '/');
      }
    } catch (e) { erro.textContent = e.message || 'Não foi possível entrar.'; form.elements.senha.select(); }
    finally { botao.disabled = false; }
  });
})();
