const swaggerUi = require('swagger-ui-express')

const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer' },
  description: 'ID do autor',
}

const authorSchema = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'José Saramago' },
  },
}

const genreSchema = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'Romance' },
  },
}

const nameBody = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string', example: 'José Saramago' } },
      },
    },
  },
}

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'BetterReads API',
    version: '1.0.0',
    description: 'API REST do clube de leitura BetterReads',
  },
  paths: {
    '/api/auth/register': {
      post: {
        summary: 'Regista um novo utilizador',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Diogo Castro' },
                  email: { type: 'string', example: 'betterreads@diogocastro.net' },
                  password: { type: 'string', example: 'segredo123' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Utilizador registado' },
          400: { description: 'Dados inválidos' },
          409: { description: 'Email já está registado' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        summary: 'Faz login e devolve um token JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'betterreads@diogocastro.net' },
                  password: { type: 'string', example: 'segredo123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login com sucesso, devolve o token' },
          400: { description: 'Dados inválidos' },
          401: { description: 'Credenciais inválidas' },
        },
      },
    },
    '/api/genres': {
      get: {
        summary: 'Lista todos os géneros',
        responses: {
          200: {
            description: 'Lista de géneros',
            content: { 'application/json': { schema: { type: 'array', items: genreSchema } } },
          },
        },
      },
      post: {
        summary: 'Cria um novo género (apenas admin)',
        security: [{ bearerAuth: [] }],
        requestBody: nameBody,
        responses: {
          201: { description: 'Género criado', content: { 'application/json': { schema: genreSchema } } },
          400: { description: 'Dados inválidos' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
          409: { description: 'Género já existe' },
        },
      },
    },
    '/api/genres/{id}': {
      get: {
        summary: 'Obtém um género pelo id',
        parameters: [idParam],
        responses: {
          200: { description: 'Género encontrado', content: { 'application/json': { schema: genreSchema } } },
          400: { description: 'ID inválido' },
          404: { description: 'Género não encontrado' },
        },
      },
      put: {
        summary: 'Atualiza um género (apenas admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: nameBody,
        responses: {
          200: { description: 'Género atualizado', content: { 'application/json': { schema: genreSchema } } },
          400: { description: 'Dados inválidos' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
          404: { description: 'Género não encontrado' },
          409: { description: 'Género já existe' },
        },
      },
      delete: {
        summary: 'Remove um género (apenas admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: 'Género removido' },
          400: { description: 'ID inválido' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
          404: { description: 'Género não encontrado' },
        },
      },
    },
    '/api/authors': {
      get: {
        summary: 'Lista todos os autores',
        responses: {
          200: {
            description: 'Lista de autores',
            content: { 'application/json': { schema: { type: 'array', items: authorSchema } } },
          },
        },
      },
      post: {
        summary: 'Cria um novo autor (apenas admin)',
        security: [{ bearerAuth: [] }],
        requestBody: nameBody,
        responses: {
          201: { description: 'Autor criado', content: { 'application/json': { schema: authorSchema } } },
          400: { description: 'Dados inválidos' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
        },
      },
    },
    '/api/authors/{id}': {
      get: {
        summary: 'Obtém um autor pelo id',
        parameters: [idParam],
        responses: {
          200: { description: 'Autor encontrado', content: { 'application/json': { schema: authorSchema } } },
          400: { description: 'ID inválido' },
          404: { description: 'Autor não encontrado' },
        },
      },
      put: {
        summary: 'Atualiza um autor (apenas admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        requestBody: nameBody,
        responses: {
          200: { description: 'Autor atualizado', content: { 'application/json': { schema: authorSchema } } },
          400: { description: 'Dados inválidos' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
          404: { description: 'Autor não encontrado' },
        },
      },
      delete: {
        summary: 'Remove um autor (apenas admin)',
        security: [{ bearerAuth: [] }],
        parameters: [idParam],
        responses: {
          204: { description: 'Autor removido' },
          400: { description: 'ID inválido' },
          401: { description: 'Token em falta ou inválido' },
          403: { description: 'Apenas administradores' },
          404: { description: 'Autor não encontrado' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
}

// monta a Swagger UI em /api-docs
function swaggerDocs(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec))
}

module.exports = swaggerDocs
