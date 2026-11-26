const Erro = require('./erro');

// Strategy: cada modalidade converte sua unidade de estoque em centavos.
const estrategias = {
  EMBALAGEM: (preco, unidades) => preco * unidades,
  GRANEL: (precoPorKg, gramas) => Math.round((precoPorKg * gramas) / 1000),
};
function calcularTotal(modo, preco, quantidade) {
  const total = estrategias[modo](preco, quantidade);
  if (total < 1) throw new Erro('O valor mínimo da venda é um centavo.');
  return total;
}
module.exports = { calcularTotal };
