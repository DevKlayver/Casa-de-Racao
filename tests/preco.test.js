const { test: caso } = process.env.JEST_WORKER_ID ? global : require('node:test');
const assert = require('node:assert/strict');
const { calcularTotal } = require('../src/domain/preco');

caso('250 g a R$ 19,90/kg custam R$ 4,98 após arredondamento', () => {
  assert.equal(calcularTotal('GRANEL', 1990, 250), 498);
});
