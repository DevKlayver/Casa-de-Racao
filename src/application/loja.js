const { criarCaixa } = require('./caixa');
const Erro = require('../domain/erro');
const { Especie, Racao } = require('../domain/entities');

async function obter(repo, id) {
  const registro = await repo.buscar(id);
  if (!registro) throw new Erro('Registro não encontrado.', 404);
  return registro;
}

function criarLoja(dados, transacao) {
  const listar = (tipo, filtro = {}) => dados[tipo].listar(filtro);
  const buscar = (tipo, id) => obter(dados[tipo], id);

  function salvar(tipo, entrada, id) {
    return transacao(async (repos) => {
      const repo = repos[tipo];
      const anterior = id ? await obter(repo, id) : null;
      let entidade;
      if (tipo === 'racoes') {
        await obter(repos.especies, entrada.especieId);
        if (anterior && anterior.modalidade !== entrada.modalidade) {
          throw new Erro('Cadastre outra ração para mudar a unidade de estoque.', 409);
        }
        entidade = new Racao(entrada);
      } else {
        entidade = new Especie(entrada);
      }
      return id ? repo.atualizar(id, entidade) : repo.criar(entidade);
    });
  }

  function excluir(tipo, id) {
    return transacao(async (repos) => {
      await obter(repos[tipo], id);
      const vinculados = tipo === 'especies'
        ? await repos.racoes.contar({ especieId: id })
        : await repos.vendas.contar({ racaoId: id });
      if (vinculados) throw new Erro('Registro possui vínculos e deve ser preservado.', 409);
      await repos[tipo].excluir(id);
    });
  }

  return { listar, buscar, salvar, excluir, ...criarCaixa(transacao) };
}
module.exports = { criarLoja };
