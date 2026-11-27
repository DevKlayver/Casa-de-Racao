// Adapter: traduz o contrato usado pela aplicação para a API do Sequelize.
class RepositorioSequelize {
  constructor(modelo, transaction) {
    this.modelo = modelo;
    this.opcoes = { transaction };
  }
  listar(where) {
    return this.modelo.findAll({ ...this.opcoes, where, raw: true, order: [['id', 'ASC']] });
  }
  buscar(id) { return this.modelo.findByPk(id, { ...this.opcoes, raw: true }); }
  contar(where) { return this.modelo.count({ ...this.opcoes, where }); }
  async criar(dados) {
    const registro = await this.modelo.create({ ...dados }, this.opcoes);
    return registro.get({ plain: true });
  }
  async atualizar(id, dados) {
    await this.modelo.update({ ...dados }, { ...this.opcoes, where: { id } });
    return this.buscar(id);
  }
  excluir(id) { return this.modelo.destroy({ ...this.opcoes, where: { id } }); }
}
function repositorios(modelos, tx) {
  return Object.fromEntries(Object.entries(modelos).map(([nome, modelo]) =>
    [nome, new RepositorioSequelize(modelo, tx)]));
}
module.exports = { repositorios };
