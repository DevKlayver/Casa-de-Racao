const Erro = require('../domain/erro');
const { Racao } = require('../domain/entities');
async function carregar(repos, id) {
  const linha = await repos.racoes.buscar(id);
  if (!linha) throw new Erro('Ração não encontrada.', 404);
  return new Racao(linha);
}
async function registrarItem(repos, { racaoId, quantidade }) {
  const racao = await carregar(repos, racaoId);
  const venda = racao.vender(quantidade);
  await repos.racoes.atualizar(racaoId, { estoque: racao.estoque });
  return repos.vendas.criar(venda);
}
function criarCaixa(transacao) {
  const vender = (item) => transacao((repos) => registrarItem(repos, item));
  const repor = (id, quantidade) => transacao(async (repos) => {
    const racao = await carregar(repos, id);
    if (!Number.isInteger(quantidade) || quantidade <= 0 || racao.estoque + quantidade > 10000000)
      throw new Erro('Quantidade de reposição inválida ou acima do limite.');
    return repos.racoes.atualizar(id, { estoque: racao.estoque + quantidade });
  });
  const fechar = ({ chave, itens }) => transacao(async (repos) => {
    const assinatura = JSON.stringify(itens.map(({ racaoId, quantidade }) => [racaoId, quantidade]));
    const [anterior] = await repos.pedidos.listar({ chave });
    if (anterior) {
      if (anterior.assinatura !== assinatura) throw new Erro('Chave já usada em outro pedido.', 409);
      return JSON.parse(anterior.comprovante);
    }
    const linhas = [];
    for (const item of itens) linhas.push(await registrarItem(repos, item));
    const comprovante = { chave, criadaEm: new Date().toISOString(), itens: linhas,
      totalCentavos: linhas.reduce((soma, item) => soma + item.totalCentavos, 0) };
    await repos.pedidos.criar({ chave, assinatura, comprovante: JSON.stringify(comprovante) });
    return comprovante;
  });
  return { vender, repor, fechar };
}
module.exports = { criarCaixa };
