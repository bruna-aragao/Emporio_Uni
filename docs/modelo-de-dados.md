# Modelo de dados

A fonte de verdade é `prisma/schema.prisma` (PostgreSQL). Resumo para quem cuida do banco:

```mermaid
erDiagram
  Usuario ||--o{ Venda : "realiza"
  Usuario ||--o{ MovimentacaoEstoque : "registra"
  Categoria ||--o{ Produto : "classifica"
  Produto ||--o{ MovimentacaoEstoque : "tem"
  Produto ||--o{ ItemVenda : "vendido em"
  Venda ||--|{ ItemVenda : "contém"
  Venda ||--o{ MovimentacaoEstoque : "gera"

  Usuario { int id string nome string email string senhaHash Perfil perfil bool ativo }
  Categoria { int id string nome }
  Produto { int id string codigo string nome decimal precoCusto decimal precoVenda int estoqueMinimo int quantidade date validade bool ativo }
  MovimentacaoEstoque { int id TipoMovimentacao tipo int quantidade decimal custoUnitario date validade MotivoAjuste motivo string observacao datetime criadoEm }
  Venda { int id decimal subtotal decimal desconto decimal total FormaPagamento formaPagamento StatusVenda status datetime criadaEm datetime canceladaEm string motivoCancelamento }
  ItemVenda { int id int quantidade decimal precoVenda decimal precoCusto }
  Configuracao { int id string nomeLoja string cnpj string endereco int estoqueMinimoPadrao bool notificacaoEmail }
```

## Decisões do modelo

- **Margem não é coluna.** É calculada: `(precoVenda − precoCusto) / precoVenda`.
- **Preço de custo e de venda do produto são nulos** até a primeira entrada de estoque. Produto sem preço não pode ser vendido.
- **Estoque mínimo nulo** significa "usar `Configuracao.estoqueMinimoPadrao`" (assim, mudar o padrão afeta quem não definiu o próprio).
- **`Produto.quantidade` só muda por `MovimentacaoEstoque`** (ENTRADA, VENDA, AJUSTE, ESTORNO), sempre na mesma transação. Nunca fica negativa.
- **`ItemVenda` grava `precoVenda` e `precoCusto` da hora da venda.** Reajustes futuros não alteram relatórios passados.
- **Custo do produto:** primeira versão usa o custo da última entrada (como o front v6). Cada entrada guarda seu `custoUnitario`, então migrar para custo médio ou lotes depois não perde histórico.
- **`Produto.validade`** guarda a validade mais próxima ainda válida, atualizada a cada entrada. Para "validade próxima" exata por lote, será preciso uma tabela de lotes (decisão pendente da equipe).
- **Cancelamento de venda** muda `status` para CANCELADA, registra quem, quando e por quê, e devolve os itens por movimentação ESTORNO. Relatórios consideram só FINALIZADA.
- **Senha** guardada apenas como hash (bcrypt) em `senhaHash` (RNF03).
- **Categorias** são uma tabela (as 7 do front entram pelo seed).
