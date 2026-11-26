# Modelagem da Casa de Ração

## Diagrama de classes do domínio

```mermaid
classDiagram
    class Especie {
      +String nome
    }
    class Racao {
      +String nome
      +Integer especieId
      +String modalidade
      +Integer precoCentavos
      +Integer estoque
      +vender(quantidade) Venda
    }
    class Venda {
      +Integer racaoId
      +String nomeRacao
      +String modalidade
      +Integer precoCentavos
      +Integer quantidade
      +Integer totalCentavos
    }
    Especie "1" <-- "0..*" Racao : destinada a
    Racao "1" <-- "0..*" Venda : registra saída de
```

A persistência atribui um ID a cada registro e preenche a data criadaEm na venda. Nome e preço são copiados para a venda para preservar as condições da compra.

## Pacotes e dependências

```mermaid
flowchart TD
    Server["server.js · composição"]
    subgraph interfaces["Interfaces HTTP"]
      R["Rotas Express"] --> C["Controllers e Zod"]
      R --> E["Middleware de erro"]
    end
    subgraph application["Aplicação"]
      U["Casos de uso da loja"]
    end
    subgraph domain["Domínio"]
      D["Especie, Racao e Venda"] --> P["Estratégias de preço"]
    end
    subgraph infrastructure["Infraestrutura"]
      A["Adaptadores de repositório"] --> B["Sequelize e SQLite"]
    end
    Web["Painel no navegador"] --> R
    Server --> R
    Server --> U
    Server --> A
    C --> U
    U --> D
    U -. "contrato injetado" .-> A
```

O caixa orquestra os lançamentos de um carrinho e persiste um comprovante na tabela pedidos. A chave única identifica novas tentativas da mesma operação. Cada item continua sendo uma Venda associada a uma Racao.

A seta tracejada representa uma chamada em tempo de execução. A aplicação recebe os repositórios por parâmetro e não importa o módulo de infraestrutura. A transação da venda usa os mesmos repositórios ligados à conexão transacional.
