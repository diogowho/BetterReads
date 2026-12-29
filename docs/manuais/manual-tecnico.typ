#import "shared.typ": page-setup, title-block

#page-setup()
#title-block([Manual Técnico])

#pagebreak()

#outline(title: [Índice], indent: auto)

#pagebreak()

= Introdução

O BetterReads é uma aplicação web para gestão de um clube de leitura.
Os utilizadores catalogam livros, escrevem críticas, organizam estantes
pessoais e participam em sessões de leitura em grupo. A aplicação está
dividida em duas zonas: o _frontoffice_, visível a todos os visitantes,
e o _backoffice_, reservado ao administrador.

Este documento descreve a arquitetura, o modelo de dados, os endpoints
da API REST e os serviços compostos implementados.

= Arquitetura

== Visão geral

A aplicação segue uma arquitetura em camadas, organizada em rotas,
controladores e serviços, sobre Node.js com Express.js:

#table(
  columns: (1fr, 2fr),
  inset: 8pt,
  align: left,
  table.header([*Camada*], [*Responsabilidade*]),
  [Rotas (src/routes/)], [Definem os endpoints HTTP e associam-nos aos controladores.],
  [Controladores (src/controllers/)], [Validam a entrada, chamam os serviços e formatam a resposta HTTP.],
  [Serviços (src/services/)], [Contêm a lógica de negócio e acedem à base de dados via Drizzle ORM.],
  [Base de dados (src/db/)], [Schema Drizzle, migrations e seeder para MySQL.],
  [Tempo real (src/realtime.js)], [Chat dos clubes via Socket.IO com autenticação JWT.],
  [Documentação (src/docs/)], [Especificação OpenAPI 3.0 servida em /api-docs.],
)

== Stack tecnológica

#table(
  columns: (1fr, 2fr),
  inset: 8pt,
  align: left,
  table.header([*Camada*], [*Tecnologia*]),
  [Servidor], [Node.js + Express.js 5],
  [Base de dados], [MySQL 8 (via Docker Compose)],
  [ORM], [Drizzle ORM (autorizado pela docente)],
  [Tempo real], [Socket.IO 4],
  [Autenticação], [JWT (jsonwebtoken) + Google OAuth 2.0],
  [Hash de passwords], [bcrypt (10 salt rounds)],
  [Documentação API], [OpenAPI 3.0 + swagger-ui-express],
  [Frontoffice], [Templates EJS + CSS + JavaScript (Fetch API)],
  [Mensagens], [JSON],
)

== Zona de frontoffice

O frontoffice é servido com templates EJS do lado do servidor. As páginas
públicas são:

#table(
  columns: (auto, 1fr),
  inset: 8pt,
  align: left,
  table.header([*Rota*], [*Descrição*]),
  [GET /], [Página inicial com os livros mais recentes.],
  [GET /livros], [Catálogo com pesquisa, filtro por género, ordenação e paginação.],
  [GET /livros/:id], [Detalhe do livro com capa, sinopse, críticas e classificação média.],
  [GET /clubes], [Lista pública de clubes de leitura.],
  [GET /clubes/:id], [Detalhe do clube com membros, sessões e chat (para membros).],
  [GET /estantes], [Estante pessoal (requer login).],
  [GET /login], [Página de login (JWT ou Google OAuth).],
  [GET /registo], [Página de registo de nova conta.],
  [GET /logout], [Termina a sessão.],
)

== Zona de backoffice

O backoffice está em /admin e é acessível apenas a utilizadores com o
perfil admin. O middleware requireAdmin verifica o role antes de
permitir o acesso.

#table(
  columns: (auto, 1fr),
  inset: 8pt,
  align: left,
  table.header([*Rota*], [*Descrição*]),
  [GET /admin], [Painel com contagens de livros, clubes, autores, géneros e críticas.],
  [GET /admin/livros], [Tabela de livros com opções de criar, editar e apagar.],
  [GET /admin/livros/novo], [Formulário de criação de livro.],
  [GET /admin/livros/:id/editar], [Formulário de edição de livro.],
  [GET /admin/autores], [Gestão de autores.],
  [GET /admin/generos], [Gestão de géneros literários.],
  [GET /admin/clubes], [Gestão de clubes.],
  [GET /admin/criticas], [Moderação de críticas.],
)

= Modelo de dados

== Entidades

O modelo de dados contém as seguintes entidades principais:

#table(
  columns: (auto, 1fr, 1fr),
  inset: 8pt,
  align: left,
  table.header([*Entidade*], [*Campos*], [*Relações*]),
  [users], [id, name, email, passwordHash, googleId, role, createdAt], [1..N reviews, shelves, lists, clubs (dono), clubMembers, clubMessages],
  [authors], [id, name], [N..N books (via bookAuthors)],
  [genres], [id, name], [N..N books (via bookGenres)],
  [books], [id, title, isbn, publicationYear, pages, synopsis, coverUrl, createdAt], [N..N authors, N..N genres, 1..N reviews, 1..N shelves],
  [bookAuthors], [bookId, authorId], [Tabela intermédia livros/autores],
  [bookGenres], [bookId, genreId], [Tabela intermédia livros/géneros],
  [reviews], [id, userId, bookId, rating (1-5), text, createdAt], [N..1 users, N..1 books],
  [shelves], [id, userId, bookId, status (quero_ler/a_ler/lido), updatedAt], [N..1 users, N..1 books],
  [lists], [id, userId, name, createdAt], [N..1 users, N..N books (via listBooks)],
  [listBooks], [listId, bookId], [Tabela intermédia listas/livros],
  [clubs], [id, name, description, ownerId, currentBookId, createdAt], [N..1 users (dono), N..1 books (livro atual)],
  [clubMembers], [clubId, userId, joinedAt], [Tabela intermédia clubes/utilizadores],
  [clubSessions], [id, clubId, bookId, sessionDate, createdAt], [N..1 clubs, N..1 books],
  [clubMessages], [id, clubId, userId, text, createdAt], [N..1 clubs, N..1 users],
)

== Regras de negócio

- Um utilizador só pode ter uma crítica por livro (restrição única em reviews).
- Um utilizador só pode ter uma entrada por livro na estante (restrição única em shelves).
- O estado da estante só pode ser quero_ler, a_ler ou lido.
- A classificação (rating) de uma crítica está entre 1 e 5.
- O criador de um clube fica automaticamente como dono e primeiro membro.
- O dono de um clube não pode sair do próprio clube (tem de o apagar).
- Só o dono do clube ou um admin podem editar o clube, definir o livro em
discussão, agendar ou apagar sessões.
- Só membros de um clube podem ler ou enviar mensagens no chat.
- Contas criadas via Google OAuth não têm password local (passwordHash nullable).

= API REST — Endpoints

A API está prefixada com /api. A autenticação faz-se com o cabeçalho
Authorization: Bearer <token> ou, no frontoffice, por cookie.

== Autenticação (/api/auth)

#table(
  columns: (auto, auto, 1fr),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*]),
  [POST], [/api/auth/register], [Regista um novo utilizador (name, email, password).],
  [POST], [/api/auth/login], [Autentica e devolve um token JWT válido por 7 dias.],
  [GET], [/api/auth/google], [Redireciona para o ecrã de consentimento Google OAuth 2.0.],
  [GET], [/api/auth/google/callback], [Troca o code da Google por um token JWT da aplicação.],
)

== Autores (/api/authors)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [GET], [/api/authors], [Lista todos os autores.], [Público],
  [GET], [/api/authors/:id], [Obtém um autor pelo id.], [Público],
  [POST], [/api/authors], [Cria um autor.], [Admin],
  [PUT], [/api/authors/:id], [Atualiza um autor.], [Admin],
  [DELETE], [/api/authors/:id], [Remove um autor.], [Admin],
)

== Géneros (/api/genres)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [GET], [/api/genres], [Lista todos os géneros.], [Público],
  [GET], [/api/genres/:id], [Obtém um género pelo id.], [Público],
  [POST], [/api/genres], [Cria um género.], [Admin],
  [PUT], [/api/genres/:id], [Atualiza um género.], [Admin],
  [DELETE], [/api/genres/:id], [Remove um género.], [Admin],
)

== Livros (/api/books)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [GET], [/api/books], [Lista paginada com filtros (q, genreId, authorId, minRating) e ordenação (title, year, rating, newest).], [Público],
  [GET], [/api/books/:id], [Detalhe do livro com autores, géneros e classificação média.], [Público],
  [POST], [/api/books], [Cria um livro.], [Admin],
  [PUT], [/api/books/:id], [Atualiza um livro.], [Admin],
  [DELETE], [/api/books/:id], [Remove um livro.], [Admin],
  [GET], [/api/books/search?q=], [Pesquisa livros na Open Library (serviço composto).], [Público],
  [POST], [/api/books/import], [Importa um livro da Open Library pelo ISBN (serviço composto).], [Admin],
  [GET], [/api/books/:id/reviews], [Lista as críticas de um livro.], [Público],
  [GET], [/api/books/:id/rating], [Classificação média e número de críticas do livro.], [Público],
)

== Críticas (/api/reviews)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [POST], [/api/reviews], [Cria uma crítica (bookId, rating 1-5, text).], [Autenticado],
  [GET], [/api/reviews/me], [Lista as críticas do utilizador autenticado.], [Autenticado],
  [PUT], [/api/reviews/:id], [Edita a própria crítica (ou qualquer uma, se admin).], [Dono/Admin],
  [DELETE], [/api/reviews/:id], [Apaga a própria crítica (ou qualquer uma, se admin).], [Dono/Admin],
)

== Estantes (/api/shelves)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [GET], [/api/shelves/me], [Estante pessoal, com filtro opcional por estado.], [Autenticado],
  [PUT], [/api/shelves/:bookId], [Marca um livro na estante (cria ou atualiza o estado).], [Autenticado],
  [DELETE], [/api/shelves/:bookId], [Remove um livro da estante.], [Autenticado],
)

== Listas personalizadas (/api/lists)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [POST], [/api/lists], [Cria uma lista personalizada (name).], [Autenticado],
  [GET], [/api/lists/me], [Lista as listas do utilizador com os respetivos livros.], [Autenticado],
  [PUT], [/api/lists/:id/books], [Substitui os livros da lista (bookIds).], [Dono],
  [DELETE], [/api/lists/:id], [Apaga uma lista.], [Dono],
)

== Clubes (/api/clubs)

#table(
  columns: (auto, auto, 1fr, auto),
  inset: 8pt,
  align: left,
  table.header([*Método*], [*Rota*], [*Descrição*], [*Acesso*]),
  [GET], [/api/clubs], [Lista paginada de clubes.], [Público],
  [GET], [/api/clubs/:id], [Detalhe do clube com membros, livro atual e sessões.], [Público],
  [POST], [/api/clubs], [Cria um clube (o criador fica dono e membro).], [Autenticado],
  [PUT], [/api/clubs/:id], [Atualiza nome, descrição ou livro em discussão.], [Dono/Admin],
  [DELETE], [/api/clubs/:id], [Apaga um clube.], [Dono/Admin],
  [POST], [/api/clubs/:id/join], [Aderir a um clube.], [Autenticado],
  [POST], [/api/clubs/:id/leave], [Sair de um clube (o dono não pode sair).], [Membro],
  [PUT], [/api/clubs/:id/book], [Define o livro em discussão.], [Dono/Admin],
  [POST], [/api/clubs/:id/sessions], [Agenda uma sessão de leitura.], [Dono/Admin],
  [DELETE], [/api/clubs/:id/sessions/:sessionId], [Apaga uma sessão.], [Dono/Admin],
  [GET], [/api/clubs/:id/messages], [Histórico do chat (últimas 50 mensagens).], [Membro],
)

= Serviços compostos

== Pesquisa na Open Library

GET /api/books/search?q=... contacta a API pública da Open Library
(openlibrary.org/search.json), sem necessidade de chave, e devolve uma
lista normalizada de livros com título, autores, ano, ISBN e URL da capa.

== Importação de livro por ISBN

POST /api/books/import é o serviço composto principal:

+ Contacta openlibrary.org/isbn/{isbn}.json para obter os dados do livro.
+ Resolve os nomes dos autores a partir das chaves da API externa.
+ Cria na base de dados local os autores que ainda não existem.
+ Cria o livro com título, ISBN, ano, páginas, sinopse e URL da capa.
+ Associa os géneros indicados no pedido (genreIds).

Se o ISBN já existir localmente, devolve 409 Conflict. Se a Open Library
não tiver o ISBN, devolve 404 Not Found.

== Classificação média

GET /api/books/:id/rating calcula a média das classificações das críticas
do livro usando AVG(rating) em SQL, devolvendo também o total de críticas.

= Tempo real (WebSockets)

O chat dos clubes usa Socket.IO. A ligação é autenticada com o token JWT
no handshake (socket.handshake.auth.token). Depois de autenticado, o
utilizador pode:

- join(clubId) — entra na sala club:{id} (apenas se for membro).
- message({ clubId, text }) — envia uma mensagem para a sala do clube.
- Recebe o evento message com as mensagens dos outros membros.

As mensagens ficam persistidas na tabela clubMessages.

= Segurança

- Passwords guardadas com hash bcrypt (10 salt rounds).
- JWT assinado com JWT_SECRET (variável de ambiente, fora do repositório).
- Token com validade de 7 dias.
- Google OAuth 2.0 com fluxo authorization_code.
- Controlo de acesso por perfil: requireAdmin para o backoffice e para
  operações de escrita na API.
- Validação de entrada em todos os controladores com códigos HTTP adecuados
  (400, 401, 403, 404, 409, 422, 502).
- Segredos em .env, nunca commitados (.env.example sem valores reais).

= Declaração de uso de IA generativa

Conforme permitido pelo enunciado (ponto 7, Considerações), declaramos que
foram usadas ferramentas de IA generativa como apoio ao desenvolvimento,
nomeadamente:

- Na redação inicial deste manual técnico e do manual do utilizador.
- Na revisão de código e sugestão de melhorias.

Todo o código foi revisto, compreendido e testado pelos elementos do grupo.

= Instalação e execução

== Pré-requisitos

- Node.js 18 ou superior
- Docker (para o MySQL)
- Typst (para o Manual de Utilizador e Manual Técnico)

== Passos

```bash
# 1. Instalar dependências
npm install

# 2. Configurar variáveis de ambiente
cp .env.example .env
# editar .env com a DATABASE_URL e JWT_SECRET

# 3. Arrancar o MySQL
docker compose up -d

# 4. Criar as tabelas e inserir dados iniciais
npm run db:generate
npm run db:migrate
npm run db:seed

# 5. Arrancar a aplicação
npm run dev
```

A aplicação fica disponível em http://localhost:3000.
A documentação Swagger em http://localhost:3000/api-docs

== Compilar os manuais

```bash
cd docs/manuais
typst compile manual-tecnico.typ
typst compile manual-utilizador.typ
```
