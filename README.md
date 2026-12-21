# BetterReads

## Requisitos

- Node.js 18 ou superior
- Docker (para a base de dados MySQL)

## Instalação

```bash
npm install
cp .env.example .env
```

Ajusta a `DATABASE_URL` no ficheiro `.env` se mudares as credenciais do MySQL

## Base de dados

```bash
docker compose up -d
npm run db:generate
npm run db:migrate
npm run db:seed
```

## Executar

```bash
npm run dev
```

A API fica em `http://localhost:3000/api` e a documentação Swagger em `http://localhost:3000/api-docs`
