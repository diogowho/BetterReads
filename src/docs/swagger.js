const swaggerUi = require("swagger-ui-express");
const spec = require("./openapi");

// monta a Swagger UI em /api-docs
function swaggerDocs(app) {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
}

module.exports = swaggerDocs;
