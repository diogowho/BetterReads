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
        summary: 'Cria um novo autor',
        requestBody: nameBody,
        responses: {
          201: { description: 'Autor criado', content: { 'application/json': { schema: authorSchema } } },
          400: { description: 'Dados inválidos' },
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
        summary: 'Atualiza um autor',
        parameters: [idParam],
        requestBody: nameBody,
        responses: {
          200: { description: 'Autor atualizado', content: { 'application/json': { schema: authorSchema } } },
          400: { description: 'Dados inválidos' },
          404: { description: 'Autor não encontrado' },
        },
      },
      delete: {
        summary: 'Remove um autor',
        parameters: [idParam],
        responses: {
          204: { description: 'Autor removido' },
          400: { description: 'ID inválido' },
          404: { description: 'Autor não encontrado' },
        },
      },
    },
  },
}

// monta a Swagger UI em /api-docs
function swaggerDocs(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec))
}

module.exports = swaggerDocs
