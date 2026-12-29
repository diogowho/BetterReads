#import "shared.typ": page-setup, title-block

#page-setup()
#title-block([Manual do Utilizador])

#pagebreak()

#outline(title: [Índice], indent: auto)

#pagebreak()

= Introdução

O BetterReads é uma plataforma para gestão de um clube de leitura. Permite
catalogar livros, escrever críticas, organizar estantes pessoais e participar
em clubes de leitura com chat em tempo real.

Este manual explica como instalar a aplicação e como usar todas as
funcionalidades, tanto no frontoffice (zona pública) como no backoffice
(zona de administração).

= Instalação

== Pré-requisitos

- Node.js 18 ou superior
- Docker e Docker Compose

== Passos de instalação

+ Clonar o repositório:
  ```bash
  git clone git@github.com:diogowho/BetterReads.git
  cd BetterReads
  ```

+ Instalar as dependências:
  ```bash
  npm install
  ```

+ Configurar as variáveis de ambiente:
  ```bash
  cp .env.example .env
  ```
  Editar o ficheiro .env e preencher:
  - DATABASE_URL — ligação ao MySQL
  - JWT_SECRET — segredo para assinar os tokens (gerar com `openssl rand -hex 16`)
  - GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET — credenciais do Google OAuth (opcional)

+ Arrancar a base de dados:
  ```bash
  docker compose up -d
  ```

+ Criar as tabelas e inserir os dados iniciais:
  ```bash
  npm run db:generate
  npm run db:migrate
  npm run db:seed
  ```

+ Arrancar a aplicação:
  ```bash
  npm run dev
  ```

+ Abrir no navegador: http://localhost:3000

== Contas de demonstração

O seeder cria duas contas para testes:

#table(
  columns: (auto, auto, auto),
  inset: 8pt,
  align: left,
  table.header([*Perfil*], [*Email*], [*Password*]),
  [Administrador], [betterreads\@diogocastro.net], [admin123],
  [Leitor], [leitor\@diogocastro.net], [leitor123],
)

= Frontoffice

== Página inicial

Em http://localhost:3000/ são mostrados os livros mais recentes adicionados
ao catálogo, com as respetivas capas.

== Catálogo de livros

Em /livros é possível:

- *Pesquisar* por título usando a caixa de pesquisa.
- *Filtrar* por género literário usando o menu suspenso.
- *Ordenar* por título, ano de publicação, classificação ou mais recentes.
- *Navegar* entre páginas de resultados.

Ao clicar num livro, abre-se a página de detalhe.

== Página do livro

Em /livros/:id são mostrados:

- Capa, título, autores, géneros, ano, número de páginas e sinopse.
- Classificação média (de 1 a 5) e número de críticas.
- Lista de críticas escritas pelos utilizadores.

Se estiver autenticado, pode ainda:

- *Marcar o livro na estante* como "Quero ler", "A ler" ou "Lido".
- *Escrever uma crítica* com classificação e texto.
- *Adicionar o livro a uma lista personalizada*.

== Clubes de leitura

Em /clubes é listada a lista pública de clubes. Ao entrar num clube
(/clubes/:id) são mostrados:

- Nome, descrição e dono do clube.
- Livro em discussão atual.
- Membros do clube.
- Sessões de leitura agendadas.

Se for membro do clube, tem acesso ao *chat em tempo real* na parte
inferior da página.

== Estante pessoal

Em /estantes (requer login) são mostradas as três estantes:

- *Quero ler* — livros que planeia ler.
- *A ler* — livros que está a ler atualmente.
- *Lido* — livros que já terminou.

Por baixo são listadas as *listas personalizadas* que criou, com os
livros de cada uma.

== Registo e login

=== Criar conta

Em /registo preencha o nome, email e password (mínimo 6 caracteres).

=== Entrar

Em /login pode autenticar-se de duas formas:

- *Email e password* — usamos as credenciais registadas.
- *Google* — clica no botão "Entrar com Google" para autenticar com a
  sua conta Google (OAuth 2.0).

=== Sair

Em qualquer página, clique em "Sair" no menu superior.

= Backoffice (administrador)

O backoffice está disponível em /admin e só é acessível a utilizadores
com o perfil de administrador.

== Painel principal

Em /admin são mostradas as contagens totais de livros, clubes, autores,
géneros e críticas na base de dados.

== Gerir livros

Em /admin/livros pode:

- Ver a lista de todos os livros.
- *Criar um novo livro* manualmente com título, ISBN, autores, géneros,
  ano, páginas, sinopse e URL da capa.
- *Importar um livro da Open Library* pelo ISBN — os dados e a capa são
  obtidos automaticamente.
- *Editar* um livro existente.
- *Apagar* um livro.

== Gerir autores

Em /admin/autores pode criar, editar e apagar autores.

== Gerir géneros

Em /admin/generos pode criar, editar e apagar géneros literários.

== Gerir clubes

Em /admin/clubes pode ver todos os clubes, editá-los ou apagá-los.

== Moderar críticas

Em /admin/criticas pode ver todas as críticas escritas pelos utilizadores
e apagá-las se violarem as regras da plataforma.

= Funcionalidades da API REST

Para programadores, a API REST está documentada em Swagger:

http://localhost:3000/api-docs

Aqui pode testar todos os endpoints diretamente no navegador, incluindo
a autenticação com o token JWT.
