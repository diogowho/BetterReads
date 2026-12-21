const idParam = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer" },
  description: "ID do autor",
};

const authorSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "José Saramago" },
  },
};

const genreSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    name: { type: "string", example: "Romance" },
  },
};

const bookSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    title: { type: "string", example: "Ensaio sobre a Cegueira" },
    isbn: { type: "string", example: "9789897160000" },
    publicationYear: { type: "integer", example: 1995 },
    pages: { type: "integer", example: 352 },
    synopsis: {
      type: "string",
      example: "Um homem fica cego sem explicação...",
    },
    coverUrl: {
      type: "string",
      example: "https://capas.exemplo.pt/ensaio.jpg",
    },
    authors: { type: "array", items: authorSchema },
    genres: { type: "array", items: genreSchema },
  },
};

const bookBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["title", "isbn", "authorIds"],
        properties: {
          title: { type: "string", example: "Ensaio sobre a Cegueira" },
          isbn: { type: "string", example: "9789897160000" },
          publicationYear: { type: "integer", example: 1995 },
          pages: { type: "integer", example: 352 },
          synopsis: { type: "string" },
          coverUrl: {
            type: "string",
            example: "https://capas.exemplo.pt/ensaio.jpg",
          },
          authorIds: {
            type: "array",
            items: { type: "integer" },
            example: [1],
          },
          genreIds: { type: "array", items: { type: "integer" }, example: [1] },
        },
      },
    },
  },
};

const reviewSchema = {
  type: "object",
  properties: {
    id: { type: "integer", example: 1 },
    bookId: { type: "integer", example: 1 },
    rating: { type: "integer", example: 5 },
    text: { type: "string", example: "Um livro marcante, recomendo." },
    createdAt: { type: "string", format: "date-time" },
    user: {
      type: "object",
      properties: {
        id: { type: "integer" },
        name: { type: "string", example: "Diogo Castro" },
      },
    },
  },
};

const reviewBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["bookId", "rating"],
        properties: {
          bookId: { type: "integer", example: 1 },
          rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
          text: { type: "string", example: "Um livro marcante, recomendo." },
        },
      },
    },
  },
};

const nameBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        required: ["name"],
        properties: { name: { type: "string", example: "José Saramago" } },
      },
    },
  },
};

const spec = {
  openapi: "3.0.3",
  info: {
    title: "BetterReads API",
    version: "1.0.0",
    description: "API REST do clube de leitura BetterReads",
  },
  paths: {
    "/api/auth/register": {
      post: {
        summary: "Regista um novo utilizador",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Diogo Castro" },
                  email: {
                    type: "string",
                    example: "betterreads@diogocastro.net",
                  },
                  password: { type: "string", example: "segredo123" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Utilizador registado" },
          400: { description: "Dados inválidos" },
          409: { description: "Email já está registado" },
        },
      },
    },
    "/api/auth/login": {
      post: {
        summary: "Faz login e devolve um token JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: {
                    type: "string",
                    example: "betterreads@diogocastro.net",
                  },
                  password: { type: "string", example: "segredo123" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Login com sucesso, devolve o token" },
          400: { description: "Dados inválidos" },
          401: { description: "Credenciais inválidas" },
        },
      },
    },
    "/api/auth/google": {
      get: {
        summary: "Redireciona para o login com Google (OAuth 2.0)",
        responses: {
          302: { description: "Redirecionamento para o OAuth da Google" },
        },
      },
    },
    "/api/auth/google/callback": {
      get: {
        summary:
          "Callback do Google OAuth: troca o code por um token JWT nosso",
        parameters: [
          {
            name: "code",
            in: "query",
            required: true,
            schema: { type: "string" },
            description: "Código de autorização devolvido pela Google",
          },
        ],
        responses: {
          200: {
            description: "Login com Google com sucesso, devolve o token JWT",
          },
          400: { description: "Code em falta ou inválido" },
          502: { description: "Erro ao obter os dados da conta Google" },
        },
      },
    },
    "/api/genres": {
      get: {
        summary: "Lista todos os géneros",
        responses: {
          200: {
            description: "Lista de géneros",
            content: {
              "application/json": {
                schema: { type: "array", items: genreSchema },
              },
            },
          },
        },
      },
      post: {
        summary: "Cria um novo género (apenas admin)",
        security: [{ bearerAuth: [] }],
        requestBody: nameBody,
        responses: {
          201: {
            description: "Género criado",
            content: { "application/json": { schema: genreSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          409: { description: "Género já existe" },
        },
      },
    },
    "/api/genres/{id}": {
      get: {
        summary: "Obtém um género pelo id",
        parameters: [idParam],
        responses: {
          200: {
            description: "Género encontrado",
            content: { "application/json": { schema: genreSchema } },
          },
          400: { description: "ID inválido" },
          404: { description: "Género não encontrado" },
        },
      },
      put: {
        summary: "Atualiza um género (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: nameBody,
        responses: {
          200: {
            description: "Género atualizado",
            content: { "application/json": { schema: genreSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Género não encontrado" },
          409: { description: "Género já existe" },
        },
      },
      delete: {
        summary: "Remove um género (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Género removido" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Género não encontrado" },
        },
      },
    },
    "/api/books": {
      get: {
        summary: "Lista livros com paginação, filtros e ordenação",
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10, maximum: 50 },
          },
          {
            name: "q",
            in: "query",
            schema: { type: "string" },
            description: "Pesquisa por título",
          },
          {
            name: "genreId",
            in: "query",
            schema: { type: "integer" },
            description: "Filtra por género",
          },
          {
            name: "authorId",
            in: "query",
            schema: { type: "integer" },
            description: "Filtra por autor",
          },
          {
            name: "minRating",
            in: "query",
            schema: { type: "number" },
            description: "Classificação média mínima (1 a 5)",
          },
          {
            name: "sort",
            in: "query",
            schema: {
              type: "string",
              enum: ["title", "year", "rating", "newest"],
              default: "newest",
            },
          },
        ],
        responses: {
          200: {
            description: "Página de livros",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: bookSchema },
                    page: { type: "integer" },
                    limit: { type: "integer" },
                    total: { type: "integer" },
                    totalPages: { type: "integer" },
                  },
                },
              },
            },
          },
          400: { description: "Parâmetros inválidos" },
        },
      },
      post: {
        summary: "Cria um novo livro (apenas admin)",
        security: [{ bearerAuth: [] }],
        requestBody: bookBody,
        responses: {
          201: {
            description: "Livro criado",
            content: { "application/json": { schema: bookSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          409: { description: "ISBN já está registado" },
        },
      },
    },
    "/api/books/search": {
      get: {
        summary: "Procura livros na Open Library (API externa)",
        parameters: [
          {
            name: "q",
            in: "query",
            required: true,
            schema: { type: "string" },
            description: "Texto de pesquisa",
          },
        ],
        responses: {
          200: { description: "Resultados da Open Library" },
          400: { description: "Parâmetro q em falta" },
          502: { description: "Erro ao contactar a API externa" },
        },
      },
    },
    "/api/books/import": {
      post: {
        summary:
          "Importa um livro da Open Library pelo ISBN, com capa (apenas admin)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["isbn"],
                properties: {
                  isbn: { type: "string", example: "9789897160000" },
                  genreIds: {
                    type: "array",
                    items: { type: "integer" },
                    example: [1],
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Livro importado",
            content: { "application/json": { schema: bookSchema } },
          },
          400: { description: "ISBN inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Livro não encontrado na Open Library" },
          409: { description: "ISBN já está registado" },
          502: { description: "Erro ao contactar a API externa" },
        },
      },
    },
    "/api/books/{id}": {
      get: {
        summary: "Obtém um livro pelo id com autores e géneros",
        parameters: [idParam],
        responses: {
          200: {
            description: "Livro encontrado",
            content: { "application/json": { schema: bookSchema } },
          },
          400: { description: "ID inválido" },
          404: { description: "Livro não encontrado" },
        },
      },
      put: {
        summary: "Atualiza um livro (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: bookBody,
        responses: {
          200: {
            description: "Livro atualizado",
            content: { "application/json": { schema: bookSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Livro não encontrado" },
          409: { description: "ISBN já está registado" },
        },
      },
      delete: {
        summary: "Remove um livro (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Livro removido" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Livro não encontrado" },
        },
      },
    },
    "/api/books/{id}/reviews": {
      get: {
        summary: "Lista as críticas de um livro",
        parameters: [idParam],
        responses: {
          200: {
            description: "Lista de críticas",
            content: {
              "application/json": {
                schema: { type: "array", items: reviewSchema },
              },
            },
          },
          400: { description: "ID inválido" },
          404: { description: "Livro não encontrado" },
        },
      },
    },
    "/api/books/{id}/rating": {
      get: {
        summary: "Devolve a classificação média de um livro",
        parameters: [idParam],
        responses: {
          200: {
            description: "Classificação média e número de críticas",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    bookId: { type: "integer" },
                    average: { type: "number", nullable: true, example: 4.5 },
                    total: { type: "integer", example: 2 },
                  },
                },
              },
            },
          },
          400: { description: "ID inválido" },
          404: { description: "Livro não encontrado" },
        },
      },
    },
    "/api/reviews": {
      post: {
        summary: "Escreve uma crítica para um livro",
        security: [{ bearerAuth: [] }],
        requestBody: reviewBody,
        responses: {
          201: {
            description: "Crítica criada",
            content: { "application/json": { schema: reviewSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          404: { description: "Livro não encontrado" },
          409: { description: "Já escreveste uma crítica para este livro" },
        },
      },
    },
    "/api/reviews/me": {
      get: {
        summary: "Lista as minhas críticas",
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: "As minhas críticas",
            content: {
              "application/json": {
                schema: { type: "array", items: reviewSchema },
              },
            },
          },
          401: { description: "Token em falta ou inválido" },
        },
      },
    },
    "/api/reviews/{id}": {
      put: {
        summary: "Edita a minha crítica (ou qualquer uma, se for admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: reviewBody,
        responses: {
          200: {
            description: "Crítica atualizada",
            content: { "application/json": { schema: reviewSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só podes editar as tuas críticas" },
          404: { description: "Crítica não encontrada" },
        },
      },
      delete: {
        summary: "Apaga a minha crítica (ou qualquer uma, se for admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Crítica apagada" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só podes apagar as tuas críticas" },
          404: { description: "Crítica não encontrada" },
        },
      },
    },
    "/api/shelves/me": {
      get: {
        summary: "A minha estante pessoal",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "status",
            in: "query",
            schema: { type: "string", enum: ["quero_ler", "a_ler", "lido"] },
            description: "Filtra por estado",
          },
        ],
        responses: {
          200: { description: "Entradas da estante com o livro" },
          400: { description: "status inválido" },
          401: { description: "Token em falta ou inválido" },
        },
      },
    },
    "/api/shelves/{bookId}": {
      put: {
        summary: "Marca um livro na minha estante (cria ou atualiza)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "bookId",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: {
                  status: {
                    type: "string",
                    enum: ["quero_ler", "a_ler", "lido"],
                    example: "a_ler",
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Estado atualizado na estante" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          404: { description: "Livro não encontrado" },
        },
      },
      delete: {
        summary: "Tira um livro da minha estante",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "bookId",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          204: { description: "Removido da estante" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          404: { description: "O livro não está na estante" },
        },
      },
    },
    "/api/lists": {
      post: {
        summary: "Cria uma lista personalizada",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name"],
                properties: {
                  name: { type: "string", example: "Favoritos de 2026" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Lista criada" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          409: { description: "Já tens uma lista com este nome" },
        },
      },
    },
    "/api/lists/me": {
      get: {
        summary: "As minhas listas com os respetivos livros",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "As minhas listas" },
          401: { description: "Token em falta ou inválido" },
        },
      },
    },
    "/api/lists/{id}": {
      delete: {
        summary: "Apaga uma das minhas listas",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Lista apagada" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só podes apagar as tuas listas" },
          404: { description: "Lista não encontrada" },
        },
      },
    },
    "/api/lists/{id}/books": {
      put: {
        summary: "Substitui os livros da minha lista",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["bookIds"],
                properties: {
                  bookIds: {
                    type: "array",
                    items: { type: "integer" },
                    example: [1, 2],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Lista atualizada com os livros" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só podes editar as tuas listas" },
          404: { description: "Lista não encontrada" },
        },
      },
    },
    "/api/clubs": {
      get: {
        summary: "Lista os clubes de leitura com paginação",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20, maximum: 50 } },
        ],
        responses: {
          200: {
            description: "Página de clubes",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: { type: "array", items: { type: "object" } },
                    page: { type: "integer" },
                    limit: { type: "integer" },
                    total: { type: "integer" },
                    totalPages: { type: "integer" },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        summary: "Cria um clube de leitura (o criador fica dono e membro)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name"],
                properties: {
                  name: { type: "string", example: "Clube dos Leitores" },
                  description: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Clube criado" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
        },
      },
    },
    "/api/clubs/{id}": {
      get: {
        summary: "Detalhes de um clube com membros, livro atual e sessões",
        parameters: [idParam],
        responses: {
          200: { description: "Clube encontrado" },
          400: { description: "ID inválido" },
          404: { description: "Clube não encontrado" },
        },
      },
      put: {
        summary: "Atualiza um clube (dono ou admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: {
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  description: { type: "string" },
                  currentBookId: { type: "integer", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Clube atualizado" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só o dono ou um admin" },
          404: { description: "Clube não encontrado" },
        },
      },
      delete: {
        summary: "Apaga um clube (dono ou admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Clube apagado" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só o dono ou um admin" },
          404: { description: "Clube não encontrado" },
        },
      },
    },
    "/api/clubs/{id}/messages": {
      get: {
        summary: "Histórico do chat do clube (só membros)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          200: { description: "Últimas 50 mensagens por ordem cronológica" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só membros do clube" },
          404: { description: "Clube não encontrado" },
        },
      },
    },
    "/api/clubs/{id}/join": {
      post: {
        summary: "Entra num clube",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          200: { description: "Clube com o novo membro" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          404: { description: "Clube não encontrado" },
          409: { description: "Já és membro deste clube" },
        },
      },
    },
    "/api/clubs/{id}/leave": {
      post: {
        summary: "Sai de um clube",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Saíste do clube" },
          400: { description: "O dono não pode sair do próprio clube" },
          401: { description: "Token em falta ou inválido" },
          404: { description: "Não és membro deste clube" },
        },
      },
    },
    "/api/clubs/{id}/book": {
      put: {
        summary: "Define o livro em discussão do clube (dono ou admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["bookId"],
                properties: { bookId: { type: "integer", example: 1 } },
              },
            },
          },
        },
        responses: {
          200: { description: "Livro em discussão atualizado" },
          400: { description: "bookId inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só o dono ou um admin" },
          404: { description: "Clube ou livro não encontrado" },
        },
      },
    },
    "/api/clubs/{id}/sessions": {
      post: {
        summary: "Agenda uma sessão de leitura (dono ou admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["sessionDate"],
                properties: {
                  sessionDate: {
                    type: "string",
                    format: "date-time",
                    example: "2027-01-10T18:00:00",
                  },
                  bookId: { type: "integer", example: 1 },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Sessão agendada" },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só o dono ou um admin" },
          404: { description: "Clube ou livro não encontrado" },
        },
      },
    },
    "/api/clubs/{id}/sessions/{sessionId}": {
      delete: {
        summary: "Apaga uma sessão agendada (dono ou admin)",
        security: [{ bearerAuth: [] }],
        parameters: [
          idParam,
          {
            name: "sessionId",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          204: { description: "Sessão apagada" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Só o dono ou um admin" },
          404: { description: "Sessão não encontrada" },
        },
      },
    },
    "/api/authors": {
      get: {
        summary: "Lista todos os autores",
        responses: {
          200: {
            description: "Lista de autores",
            content: {
              "application/json": {
                schema: { type: "array", items: authorSchema },
              },
            },
          },
        },
      },
      post: {
        summary: "Cria um novo autor (apenas admin)",
        security: [{ bearerAuth: [] }],
        requestBody: nameBody,
        responses: {
          201: {
            description: "Autor criado",
            content: { "application/json": { schema: authorSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
        },
      },
    },
    "/api/authors/{id}": {
      get: {
        summary: "Obtém um autor pelo id",
        parameters: [idParam],
        responses: {
          200: {
            description: "Autor encontrado",
            content: { "application/json": { schema: authorSchema } },
          },
          400: { description: "ID inválido" },
          404: { description: "Autor não encontrado" },
        },
      },
      put: {
        summary: "Atualiza um autor (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: nameBody,
        responses: {
          200: {
            description: "Autor atualizado",
            content: { "application/json": { schema: authorSchema } },
          },
          400: { description: "Dados inválidos" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Autor não encontrado" },
        },
      },
      delete: {
        summary: "Remove um autor (apenas admin)",
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: "Autor removido" },
          400: { description: "ID inválido" },
          401: { description: "Token em falta ou inválido" },
          403: { description: "Apenas administradores" },
          404: { description: "Autor não encontrado" },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
};

module.exports = spec
