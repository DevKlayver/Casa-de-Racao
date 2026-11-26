const Erro = require('./erro');
const { calcularTotal } = require('./preco');

class Especie {
  constructor({ nome }) { this.nome = nome.trim(); }
}
class Racao {
  constructor(dados) { Object.assign(this, dados); }
  vender(quantidade) {
    if (!Number.isInteger(quantidade) || quantidade < 1) throw new Erro('Quantidade inválida.');
    if (quantidade > this.estoque) throw new Erro('Estoque insuficiente.', 409);
    const venda = new Venda(this, quantidade);
    this.estoque -= quantidade;
    return venda;
  }
}
class Venda {
  constructor(racao, quantidade) {
    this.racaoId = racao.id;
    this.nomeRacao = racao.nome;
    this.modalidade = racao.modalidade;
    this.precoCentavos = racao.precoCentavos;
    this.quantidade = quantidade;
    this.totalCentavos = calcularTotal(this.modalidade, this.precoCentavos, quantidade);
  }
}
module.exports = { Especie, Racao, Venda };
