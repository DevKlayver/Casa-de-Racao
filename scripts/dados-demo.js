const { calcularTotal } = require('../src/domain/preco');
async function popular(r) {
    if (await r.especies.contar({}) || await r.racoes.contar({}) || await r.vendas.contar({})) return;
    const amostras = [
      ['Cães','Cães adultos • carne e arroz','EMBALAGEM',8990,18],
      ['Gatos','Gatos castrados • salmão','GRANEL',2990,8500],
      ['Aves','Mistura para calopsitas','GRANEL',1990,920],
      ['Equinos','Equinos manutenção • 25 kg','EMBALAGEM',12700,3],
      ['Peixes','Ração flutuante para tilápias','GRANEL',1690,6200],
      ['Coelhos','Coelhos adultos • 1 kg','EMBALAGEM',1890,0],
    ];
    for (const [indice,[especie,nome,modalidade,precoCentavos,estoque]] of amostras.entries()) {
      const e = await r.especies.criar({nome:especie});
      const p = await r.racoes.criar({nome,modalidade,precoCentavos,estoque,especieId:e.id});
      for (let dia=0; dia<7; dia++) {
        if ((dia+indice)%3 === 0) continue;
        const criadaEm = new Date();
        criadaEm.setDate(criadaEm.getDate()-dia);
        const quantidade = modalidade==='GRANEL' ? 250*(indice+1) : 1+(dia%2);
        const totalCentavos = calcularTotal(modalidade,precoCentavos,quantidade);
        await r.vendas.criar({racaoId:p.id,nomeRacao:nome,modalidade,precoCentavos,quantidade,totalCentavos,criadaEm});
      }
    }
}
module.exports = { popular };
