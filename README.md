# Empório Uni — API

Back-end do Empório Uni: **NestJS + Prisma + PostgreSQL**, tudo rodando em Docker.

## Como rodar

```bash
cp .env.example .env            # ajuste o JWT_SECRET
docker compose up --build       # sobe banco (5432), API (3000) e front estático (8080)
docker compose exec api npx prisma db seed   # carrega categorias, usuários e produtos de teste
```

- Documentação interativa (Swagger): http://localhost:3000/docs
- Teste rápido: http://localhost:3000/api/health
- Usuários de teste (senha `123456`): `peter@emporio.com` (Gerente) e `yelena@emporio.com` (Vendedor)

O serviço `web` serve a pasta `front/`.

### Rodando a API fora do Docker (desenvolvimento)

```bash
docker compose up db -d         # só o banco
npm install
npx prisma db push              # cria as tabelas
npm run prisma:seed
npm run start:dev               # http://localhost:3000
```

## Estrutura

```
prisma/schema.prisma    modelo de dados (todas as entidades do projeto)
prisma/seed.ts          dados iniciais de desenvolvimento
src/auth/               login (JWT), guards de autenticação e de perfil
src/categorias/         listagem de categorias
src/configuracoes/      dados da loja e estoque mínimo padrão
src/produtos/           cadastro, busca, status de estoque e margem
src/estoque/            entradas, ajustes, movimentações e alertas
src/usuarios/           colaboradores (só Gerente)
src/vendas/             vendas do Caixa e cancelamento
src/relatorios/         Dashboard e Lucratividade (só Gerente)
docs/                   contrato da API e modelo de dados (para o front e para quem cuida do banco)
```

Cada módulo de negócio novo (estoque, vendas, usuários, relatórios) segue o mesmo padrão: `module`, `controller`, `service` e `dto/`.

## Regras já implementadas (vindas do front v6)

- Código do produto opcional: se vazio, o sistema gera `EMP-000123`; o prefixo `EMP-` é reservado; código duplicado é recusado.
- Estoque mínimo opcional: se vazio, vale o padrão das Configurações (10).
- Status: **crítico** até metade do mínimo, **baixo** até o mínimo, **ok** acima.
- Margem calculada `(venda − custo) / venda`, nunca salva.
- Escrita (criar/editar produto, alterar configurações) só para **Gerente**; o Vendedor consulta.
- Usuário inativado perde o acesso imediatamente.

## Status

Todas as telas do front estão ligadas à API (Caixa, Estoque, Colaboradores, Configurações, Dashboard e Lucratividade). Rotas em `docs/contrato-api.md`.

## Migrations

O Docker usa `prisma db push` para facilitar o início. Quando o modelo estabilizar:

```bash
npx prisma migrate dev --name init   # gera prisma/migrations (commitar no Git)
```

e troque no `Dockerfile` o `db push` por `npx prisma migrate deploy`.
