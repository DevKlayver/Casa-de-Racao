const schema = require('./esquemas');
function controllers(loja, tipo) {
  const id = (req) => schema.id.parse(req.params.id);
  const entrada = (req) => schema[tipo].parse(req.body);
  return {
    listar: async (req, res) => {
      const filtro = tipo === 'racoes' ? schema.filtros.parse(req.query) : {};
      res.json(await loja.listar(tipo, filtro));
    },
    buscar: async (req, res) => res.json(await loja.buscar(tipo, id(req))),
    criar: async (req, res) => {
      const registro = tipo === 'vendas' ? await loja.vender(entrada(req))
        : await loja.salvar(tipo, entrada(req));
      res.location('/' + tipo + '/' + registro.id).status(201).json(registro);
    },
    atualizar: async (req, res) => res.json(await loja.salvar(tipo, entrada(req), id(req))),
    excluir: async (req, res) => { await loja.excluir(tipo, id(req)); res.sendStatus(204); },
  };
}
module.exports = controllers;
