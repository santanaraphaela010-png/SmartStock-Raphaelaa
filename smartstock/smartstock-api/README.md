# SmartStock API

API REST de controle de estoque (Node.js + Express + PostgreSQL) com documentação Swagger.

## Requisitos
- Node.js 18+
- PostgreSQL

## Como rodar
1. `npm install`
2. Crie o banco: `createdb smartstock` (ou pelo pgAdmin)
3. Crie as tabelas: `psql -d smartstock -f database/schema.sql`
4. Copie `.env.example` para `.env` e ajuste o `DATABASE_URL`
5. `npm start`

API em `http://localhost:3000` · Swagger em `http://localhost:3000/api-docs`

## Endpoints
| Método | Rota | Descrição |
|---|---|---|
| GET | /products?search=&category= | Listar/pesquisar |
| GET | /products/:id | Buscar um |
| POST | /products | Cadastrar |
| PUT | /products/:id | Atualizar |
| DELETE | /products/:id | Excluir |
| GET | /movements?product_id= | Histórico |
| POST | /movements | Entrada/Saída (atualiza estoque) |
| GET | /dashboard | Indicadores |
| GET | /reports?from=&to= | Entradas, saídas, saldo e itens por categoria |

## Modelo do banco
`products (1) ──< (N) movements`
- **products**: id, name, category, description, quantity, min_stock, price, created_at
- **movements**: id, product_id (FK), type (ENTRADA/SAIDA), quantity, responsible, note, created_at

## Estrutura
```
src/
  routes/ (products, movements, dashboard)
  app.js, server.js, db.js, swagger.js, utils.js
database/schema.sql
```
