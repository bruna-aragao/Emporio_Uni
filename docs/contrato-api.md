# Contrato da API — Empório Uni

Base: `http://localhost:3000/api` · JSON · documentação interativa em `/docs`.

## Convenções

- **Autenticação:** `Authorization: Bearer <accessToken>` (token devolvido no login, vale 8 h). Sair = descartar o token no front.
- **Perfis:** `GERENTE` (tudo) e `VENDEDOR` (somente Caixa). O back confere o perfil em cada rota.
- **Dinheiro:** número em reais com 2 casas (`12.5`). **Datas:** `YYYY-MM-DD`.
- **Erros:** `{ "statusCode": 409, "message": "Já existe um produto com esse código.", "error": "Conflict" }`.
  Validação devolve `message` como lista. Códigos usados: 400, 401 (sem login/sessão), 403 (sem permissão), 404, 409.
- **Preços e custos nunca vêm do front** em uma venda: o back lê do produto.

## Endpoints

### Implementados

| Método | Rota | Quem | Para quê |
|---|---|---|---|
| GET | `/health` | público | verificar se a API está no ar |
| POST | `/auth/login` | público | entrar (e-mail e senha) |
| GET | `/auth/me` | logado | nome, e-mail e perfil do usuário (menu) |
| GET | `/categorias` | logado | preencher o seletor de categoria |
| GET | `/configuracoes` | logado | dados da loja, estoque mínimo padrão e prazo de reposição (dias) |
| PUT | `/configuracoes` | Gerente | salvar configurações |
| GET | `/produtos?q=&status=&categoriaId=&situacao=` | logado | Estoque (lista/filtros) e Caixa (busca por nome ou código). `situacao`: `ativos` (padrão), `inativos` ou `todos` — inativos só para Gerente |
| GET | `/produtos/:id` | logado | detalhe do produto |
| POST | `/produtos` | Gerente | cadastrar produto |
| PATCH | `/produtos/:id` | Gerente | editar produto (não altera quantidade, custo nem preço) |
| PATCH | `/produtos/:id/inativar` | Gerente | inativar produto (UC05 – excluir): some do Caixa, alertas e Dashboard; histórico fica |
| PATCH | `/produtos/:id/reativar` | Gerente | reativar produto inativo |
| POST | `/produtos/:id/entradas` | Gerente | registrar entrada (novo carregamento) |
| POST | `/produtos/:id/ajustes` | Gerente | perda, quebra ou contagem |
| GET | `/estoque/movimentacoes?produtoId=&limite=` | Gerente | histórico de movimentações |
| GET | `/estoque/sugestoes-minimo` | Gerente | estoque mínimo sugerido por produto ativo, calculado pelas vendas dos últimos 30 dias |
| GET | `/estoque/alertas` | logado | produtos no mínimo ou abaixo (UC10), do mais crítico ao menos |
| GET | `/usuarios` | Gerente | listar colaboradores |
| POST | `/usuarios` | Gerente | cadastrar colaborador (nome, e-mail, senha, cargo) |
| PATCH | `/usuarios/:id` | Gerente | editar colaborador; senha em branco mantém a atual |
| POST | `/vendas` | logado | finalizar venda (UC07): confere preço e estoque, baixa o estoque |
| GET | `/vendas?de=&ate=&status=` | logado | vendas (Gerente: todas; Vendedor: só as próprias), com itens |
| POST | `/vendas/:id/cancelar` | logado | cancelar venda finalizada (UC08), devolve ao estoque |
| GET | `/dashboard?periodo=hoje\|7\|30` | Gerente | KPIs (com período anterior), vendas dos últimos 7 dias, curva ABC, estoque baixo, validade próxima |
| GET | `/relatorios/lucratividade?periodo=hoje\|7\|30` | Gerente | receita, custo, lucro e margem: resumo, por dia, por categoria e por produto |

## Exemplos

**POST /usuarios** (só Gerente)
```json
{ "nome": "Natasha Romanoff", "email": "natasha@emporio.com", "senha": "123456", "perfil": "VENDEDOR" }
```
Resposta `201`: `{ "id": 4, "nome": "Natasha Romanoff", "email": "natasha@emporio.com", "perfil": "VENDEDOR", "ativo": true }`.
Regras: e-mail único (409), senha com 6+ caracteres, o gerente não inativa nem muda o cargo do próprio usuário (400).
Usuário inativado perde o acesso na hora.

**POST /auth/login**
```json
{ "email": "peter@emporio.com", "senha": "123456" }
```
Resposta `200`:
```json
{
  "accessToken": "eyJhbGciOi...",
  "usuario": { "id": 2, "nome": "Peter Parker", "email": "peter@emporio.com", "perfil": "GERENTE" }
}
```

**POST /produtos** (código e estoqueMinimo opcionais)
```json
{ "nome": "Macarrão 500g", "categoriaId": 1 }
```
Resposta `201` (produto novo nasce sem preço e sem estoque; os dois vêm da primeira entrada):
```json
{
  "id": 12, "codigo": "EMP-000012", "nome": "Macarrão 500g",
  "categoria": { "id": 1, "nome": "Mercearia" },
  "precoCusto": null, "precoVenda": null, "margem": null,
  "quantidade": 0, "estoqueMinimo": null, "estoqueMinimoEfetivo": 10,
  "status": "critico", "validade": null, "ativo": true
}
```

**GET /produtos?q=cola&status=baixo** devolve uma lista de objetos no formato acima.

**POST /produtos/:id/entradas** (`precoVenda` obrigatório; `validade` opcional)
```json
{ "quantidade": 24, "custoUnitario": 3.2, "precoVenda": 4.5, "validade": "2027-03-10" }
```

**POST /produtos/:id/ajustes** (em `CONTAGEM`, `quantidade` é a quantidade contada)
```json
{ "motivo": "PERDA", "quantidade": 2, "observacao": "caixa molhada" }
```

**POST /vendas** (`desconto` em reais, o percentual o front converte)
```json
{
  "itens": [ { "produtoId": 4, "quantidade": 2 }, { "produtoId": 6, "quantidade": 1 } ],
  "desconto": 0,
  "formaPagamento": "PIX"
}
```
`formaPagamento`: `DINHEIRO`, `DEBITO`, `CREDITO` ou `PIX`. Se faltar estoque, a venda inteira é recusada (409) e nada é baixado.

**POST /vendas/:id/cancelar**
```json
{ "motivo": "Desistência do cliente", "senha": "••••••", "gerenteEmail": "peter@emporio.com" }
```
- **Gerente:** `senha` é a própria; não envia `gerenteEmail`.
- **Vendedor:** só cancela venda própria e precisa do `gerenteEmail` e da `senha` de um gerente ativo (o gerente que autoriza fica registrado na venda).
- Senha inválida devolve **403** (não 401, para o front não tratar como sessão expirada).
- O back devolve os itens ao estoque (movimentação `ESTORNO`), registra quem, quando e por quê, e a venda deixa de contar nos relatórios.

**GET /dashboard?periodo=hoje** e **GET /relatorios/lucratividade?periodo=7** (só Gerente)
- `periodo`: `hoje`, `7` ou `30` (os últimos N dias contando hoje, no fuso da loja, UTC-3). Padrão: `hoje` no dashboard e `7` na lucratividade.
- `anterior` traz os mesmos números para o período anterior de mesmo tamanho (ontem, 7 ou 30 dias antes), para o front mostrar a variação.
- Só contam vendas **FINALIZADAS**. Receita = total da venda (já com desconto); o desconto é dividido entre os itens proporcionalmente ao valor de cada um.
- Custo = custo das mercadorias vendidas (o `precoCusto` gravado no item na hora da venda). Lucro = receita − custo. Margem = lucro ÷ receita.
- Curva ABC por receita: **A** = produtos que formam os primeiros 80% da receita, **B** = até 95%, **C** = o restante.
- O CSV de "Exportar relatório" é gerado no front a partir desta resposta.

**GET /estoque/sugestoes-minimo** (só Gerente) — uma linha por produto ativo:
`{ produtoId, sugerido, motivo, mediaDiaria, desvioPadrao, diasAnalisados, diasComVenda, vendidos, prazoReposicaoDias }`
- Fórmula (ponto de pedido): `mínimo = média diária × prazo + 1,65 × desvio padrão diário × √prazo`, arredondado para cima.
- Usa só vendas **FINALIZADAS** dos últimos 30 dias (produto cadastrado há menos tempo: desde o cadastro). Dias sem venda contam como 0.
- `sugerido = null` (com `motivo`) quando não houve venda ou quando o produto foi vendido em menos de 3 dias diferentes.
- É só sugestão: o gerente aplica no "Editar produto" (campo Estoque mínimo). O prazo de reposição fica em Configurações (padrão 7 dias).
