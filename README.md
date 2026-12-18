# Comandaê

Sistema de comandas, caixa e gestão para quiosques e pequenos comércios.

Status: em desenvolvimento.

## Estrutura

- `backend/`: API em Node.js
- `database/`: migrações e dados de teste (PostgreSQL)
- `app/`: aplicativo (previsto)
- `docs/`: especificação e decisões (previsto)
- `design/`: telas do Figma (previsto)

## Tecnologias

Node.js, PostgreSQL (Supabase), React e Capacitor (previstos).

## Rodando o backend

1. Dentro de `backend/`, instalar as dependências com `npm install`.
2. Copiar `.env.example` para `.env` e preencher o `DATABASE_URL`.
3. Testar a conexão com `node --env-file=.env teste-conexao.js`.

## Banco de dados

As migrações em `database/` são numeradas e aplicadas em ordem.
Os dados de teste ficam em `database/seeds/dev.sql` e servem só para desenvolvimento.
