# Celeiro | Casa de Ração

Projeto de Sistemas de Informação. **Integrantes:** Ronald Klaive e José Tailan da Silva Barbosa.

## Login do administrador

Abra o painel e entre com o usuário **admin** e a senha inicial fornecida com a entrega. A sessão do servidor dura oito horas. Use **Sair da conta** no menu para encerrá-la. O Swagger e as operações de estoque, caixa e vendas exigem login. Para usar outra senha no servidor, defina `CELEIRO_ADMIN_SENHA` no arquivo local .env e reinicie o processo. O arquivo .env é ignorado pelo Git. A demonstração HTML offline simula o acesso na aba e usa a senha inicial do pacote.

## Abrir o sistema

**Para conhecer agora:** extraia o ZIP e abra **ABRIR-DEMO.html** no Chrome ou Edge. A demonstração funciona offline, inclui seis espécies e um histórico fictício de sete dias. Permite vender, repor, cadastrar e exportar. As alterações da prévia ficam na sessão da aba quando o navegador permite.

**Para o trabalho da faculdade:** use Node.js 20 ou 22. No Windows, clique em **INICIAR.cmd** e abra [o painel](http://localhost:3000). O primeiro uso instala as dependências e precisa de internet. O painel e o Swagger compartilham a mesma API Express e o banco SQLite. Para apresentar o sistema real já preenchido, execute **DEMONSTRACAO.cmd** e abra [a loja de demonstração](http://localhost:3001). Essa opção usa um arquivo SQLite separado chamado demonstracao.sqlite.

### Telas e fluxo de atendimento

| Tela | O que o atendente pode fazer |
| --- | --- |
| Visão geral | Conferir o faturamento dos últimos sete dias, lançamentos recentes e alertas de reposição. |
| Caixa | Buscar por nome ou espécie, incluir vários produtos, ajustar quantidades, revisar o total e imprimir o comprovante do pedido. |
| Estoque | Cadastrar, editar e excluir rações, filtrar produtos e registrar entradas de estoque. |
| Espécies | Manter os grupos de animais e consultar quantas rações pertencem a cada grupo. |
| Histórico | Consultar os itens vendidos por data ou nome e exportar o resultado para CSV. |

Os alertas são exibidos quando restam até 1 kg a granel ou 3 embalagens. No caixa, as quantidades são informadas em gramas ou unidades. Todos os itens do pedido são gravados na mesma transação. Se faltar estoque em qualquer item, nenhuma baixa é confirmada. O navegador conserva o carrinho durante a sessão e reutiliza a chave do pedido em uma nova tentativa de fechamento. Cada item vendido aparece como um lançamento no histórico.

Para mostrar a regra de negócio na apresentação, abra a loja de demonstração com SQLite, venda 250 g de mistura para calopsitas e confira o total de R$ 4,98. Em Estoque, observe a queda de 920 g para 670 g no primeiro uso. Registre uma entrada de 1.000 g e confira o saldo de 1,67 kg. Abra /api-docs/ para mostrar os endpoints e os exemplos de payload.

## Proposta para aprovação

Uma casa de ração atende clientes que compram desde uma pequena porção de alimento para peixes até sacos inteiros de ração para bovinos. A API organiza o catálogo por espécie, calcula o valor da venda na unidade correta e registra a saída de estoque. A equipe pode cadastrar cães, gatos, aves, suínos, equinos ou outras espécies sem alterar o código. Cada ração deste modelo atende uma espécie e cada lançamento de venda registra uma ração. Um pedido de balcão pode reunir até 50 lançamentos.

## Executar no Windows, Linux ou macOS

Use Node.js 20 ou 22 com npm. Extraia o projeto e abra o terminal na pasta que contém `package.json`.

```sh
npm install
npm start
```

Abra [Swagger UI](http://localhost:3000/api-docs/). O primeiro início cria as tabelas do SQLite em `loja.sqlite`. Para ajustar a porta ou o caminho do banco, copie `.env.example` para `.env` e edite os valores. O banco inicia vazio. No Swagger, abra uma operação, clique em **Try it out**, edite o JSON e clique em **Execute**.

## Demonstração em cinco minutos

Os IDs abaixo usam um banco novo. Em um banco já preenchido, use o ID devolvido no cadastro.

1. Em `POST /especies`, envie `{"nome":"Aves"}`.
2. Em `POST /racoes`, envie `{"nome":"Mistura para calopsitas","especieId":1,"modalidade":"GRANEL","precoCentavos":1990,"estoque":5000}`. A loja passa a ter 5 kg a R$ 19,90/kg.
3. Em `POST /vendas`, envie `{"racaoId":1,"quantidade":250}`. Confira `totalCentavos: 498`. O valor exato de 497,5 centavos é arredondado para R$ 4,98.
4. Consulte `GET /racoes/1`. Restam 4.750 g. Tente vender 4.751 g e observe a resposta 409. Consulte novamente o estoque e o histórico.
5. Cadastre uma segunda ração com modalidade `EMBALAGEM`, estoque 10 e preço 8900. Venda duas unidades usando o ID retornado. A resposta informa 17800 centavos e o estoque passa a oito embalagens.

## Endpoints

| Recurso | Operações | Finalidade |
| --- | --- | --- |
| /especies | GET, POST | Listar e cadastrar espécies |
| /especies/{id} | GET, PUT, DELETE | Consultar, substituir e excluir cadastro livre |
| /racoes | GET, POST | Listar, filtrar por `?especieId=1` e cadastrar |
| /racoes/{id} | GET, PUT, DELETE | Consultar, atualizar preço e estoque ou excluir |
| /vendas | GET, POST | Consultar histórico e registrar saída |
| /vendas/{id} | GET | Consultar uma venda |
| /pedidos | POST | Fechar um carrinho e obter o comprovante |
| /racoes/{id}/reposicoes | POST | Somar uma entrada ao saldo da ração |

PUT recebe o cadastro completo. A criação responde 201 com o cabeçalho Location. A exclusão responde 204. O contrato com exemplos de entrada, saída e erros fica em [swagger.json](swagger.json).

## Regras de negócio

- Preços são inteiros em centavos. Na modalidade GRANEL, o preço é por kg e o estoque é em gramas. Em EMBALAGEM, preço e estoque se referem a uma embalagem fechada.
- Uma venda exige quantidade inteira positiva, estoque suficiente e valor final de pelo menos um centavo. A modalidade de uma ração cadastrada é fixa, para preservar a interpretação das quantidades.
- Baixa e registro de venda compartilham uma transação de escrita SQLite. A falha de uma etapa desfaz a operação. O histórico guarda o nome, a modalidade e o preço praticados na data da venda.
- Cada espécie tem nome único. Espécies com rações e rações com vendas permanecem no histórico. IDs inexistentes retornam 404, entradas inválidas retornam 400 e conflitos com o estado do cadastro retornam 409.

## Estrutura e justificativa de projeto

| Local | Responsabilidade |
| --- | --- |
| public | Interface web responsiva, servida pelo Express na raiz |
| scripts | Banco de demonstração e geração da prévia offline |
| src/domain | Entidades Especie, Racao e Venda, erro de negócio e cálculo de preço |
| src/application/loja.js | Casos de uso de cadastro, consulta, exclusão e venda |
| src/infrastructure | Conexão e modelos Sequelize, transações e repositórios SQLite |
| src/interfaces | Rotas Express, controllers, esquemas Zod e middleware de erro |
| src/app.js e src/server.js | Configuração HTTP e composição de dependências no início do programa |
| tests | Regras de negócio isoladas e integração HTTP com SQLite em memória |
| docs | Diagramas, contrato e gerador Swagger |

| Princípio ou padrão | Onde foi aplicado e por quê |
| --- | --- |
| GoF Strategy | Em `domain/preco.js`, um mapa seleciona a função que calcula o preço por grama ou embalagem. Uma nova estratégia pode ser registrada sem modificar o fluxo de venda. |
| GoF Adapter | `RepositorioSequelize` adapta findByPk, findAll, count e update ao contrato buscar, listar, contar e atualizar. O serviço recebe registros simples e os testes podem substituir o ORM por stubs. |
| GRASP Controller | Os controllers recebem as operações HTTP, validam a entrada e delegam à aplicação. |
| GRASP Information Expert | Racao conhece seu estoque e decide se consegue atender à venda. Venda mantém os dados da cobrança no momento da compra. |
| SOLID SRP | Cálculo de preço, orquestração da venda, persistência e apresentação HTTP têm responsabilidades separadas. |
| SOLID DIP | criarLoja recebe os repositórios e a função transacional por injeção. A aplicação depende do comportamento dessas dependências e só o adaptador importa Sequelize. |
| SOLID OCP | O serviço vender trabalha com o mesmo contrato de cálculo para as duas modalidades e permanece independente da fórmula de cada uma. |

Veja os [diagramas de classes e arquitetura](docs/diagramas.md). O GitHub renderiza os blocos Mermaid ao abrir o arquivo.

## Testes, cobertura e Swagger

```sh
npm test
npm run test:coverage
npm run lint
npm run swagger
```

O Jest exige ao menos 40% de linhas, instruções, funções e ramificações. Abra `coverage/lcov-report/index.html` após o comando de cobertura. Os testes de integração usam Supertest e um banco em memória novo por teste. Um teste força erro de gravação e verifica se o saldo foi restaurado. O gerador Swagger detecta operações com swagger-autogen, compara com o contrato e grava as descrições e exemplos em swagger.json. A interface utiliza swagger-ui-express.

**TDD documentado.** A primeira especificação em `tests/preco.test.js` fixou 498 centavos para 250 g de ração a 1990 centavos/kg. No vermelho, uma implementação provisória retornou 0 e a asserção falhou com `0 !== 498`. No verde, a divisão por mil seguida de arredondamento fez o teste passar. Na refatoração, a fórmula foi movida para a estratégia GRANEL. O mesmo teste continuou passando. Essa especificação e os testes isolados também rodam com `node --test tests/preco.test.js tests/loja.test.js`.

## Entrega da dupla

Confirmar a aprovação do tema com o professor e substituir o campo do segundo integrante. Criar o repositório público da dupla e usar Issues para dividir tarefas reais. Exemplo: um integrante amplia a consulta de rações e testa a rota, enquanto o outro acrescenta testes de limites de quantidade. Cada integrante trabalha em uma branch própria, abre um pull request e revisa o trabalho do colega. Guardar o package-lock.json gerado na primeira instalação. O fluxo em `.github/workflows/verificar.yml` executa lint, geração Swagger e testes com cobertura em pushes e pull requests. Conferir os resultados antes de apresentar. Cada integrante envia o mesmo link do repositório individualmente no AVA.
