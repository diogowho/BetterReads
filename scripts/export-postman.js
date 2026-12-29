const spec = require("../docs/openapi.json");
const fs = require("fs");
const path = require("path");

const BASE_URL = "{{base_url}}";

// converte um path OpenAPI (/api/books/{id}) num path Postman (/api/books/:id)
function openapiPathToPostman(p) {
  return p.replace(/\{(\w+)\}/g, ":$1");
}

// extrai os parâmetros de query de um path OpenAPI
function extractQueryParams(op) {
  if (!op.parameters) return [];
  return op.parameters
    .filter((p) => p.in === "query")
    .map((p) => ({
      key: p.name,
      value: "",
      description: p.description || "",
      disabled: !p.required,
    }));
}

// extrai os parâmetros de path
function extractPathParams(op) {
  if (!op.parameters) return [];
  return op.parameters
    .filter((p) => p.in === "path")
    .map((p) => ({
      key: p.name,
      value: "1",
      description: p.description || "",
    }));
}

// constrói o corpo do pedido a partir do requestBody OpenAPI
function buildBody(op) {
  if (!op.requestBody) return null;
  const content = op.requestBody.content;
  if (!content || !content["application/json"]) return null;
  const schema = content["application/json"].schema;
  if (!schema || !schema.properties) return null;

  const body = {};
  for (const [key, prop] of Object.entries(schema.properties)) {
    if (prop.example !== undefined) {
      body[key] = prop.example;
    } else if (prop.type === "string") {
      body[key] = "";
    } else if (prop.type === "integer" || prop.type === "number") {
      body[key] = 0;
    } else if (prop.type === "array") {
      body[key] = prop.items?.example || [];
    } else if (prop.type === "boolean") {
      body[key] = false;
    } else {
      body[key] = null;
    }
  }
  return {
    mode: "raw",
    raw: JSON.stringify(body, null, 2),
    options: { raw: { language: "json" } },
  };
}

// constrói um item Postman a partir de uma operação OpenAPI
function buildRequest(path, method, op, tag) {
  const urlPath = openapiPathToPostman(path);
  const queryParams = extractQueryParams(op);
  const pathVars = extractPathParams(op);

  const url = {
    raw: BASE_URL + urlPath + (queryParams.length > 0 ? "?" + queryParams.map((q) => `${q.key}=${q.value}`).join("&") : ""),
    host: [BASE_URL],
    path: urlPath.split("/").filter(Boolean),
  };

  if (queryParams.length > 0) {
    url.query = queryParams;
  }
  if (pathVars.length > 0) {
    url.variable = pathVars;
  }

  const request = {
    method: method.toUpperCase(),
    header: [],
    url,
  };

  // adiciona header de autenticação se a operação tiver security
  if (op.security && op.security.length > 0) {
    request.header.push({
      key: "Authorization",
      value: "Bearer {{token}}",
      type: "text",
    });
  }

  // adiciona Content-Type e corpo se houver requestBody
  const body = buildBody(op);
  if (body) {
    request.header.push({
      key: "Content-Type",
      value: "application/json",
      type: "text",
    });
    request.body = body;
  }

  return {
    name: op.summary || `${method.toUpperCase()} ${path}`,
    request,
    response: [],
  };
}

// agrupar operações por tag
function buildCollection(spec) {
  const tags = {};

  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(methods)) {
      if (typeof op !== "object" || !op.tags) continue;
      const tag = op.tags[0] || "Geral";
      if (!tags[tag]) tags[tag] = [];
      tags[tag].push(buildRequest(path, method, op, tag));
    }
  }

  const items = Object.entries(tags).map(([tag, requests]) => ({
    name: tag,
    item: requests,
  }));

  return {
    info: {
      name: "BetterReads API",
      description: "API REST do clube de leitura BetterReads",
      schema:
        "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    item: items,
    variable: [
      {
        key: "base_url",
        value: "http://localhost:3000",
        type: "string",
      },
      {
        key: "token",
        value: "",
        type: "string",
      },
    ],
  };
}

const collection = buildCollection(spec);
const out = path.join(__dirname, "..", "docs", "BetterReads.postman_collection.json");
fs.writeFileSync(out, JSON.stringify(collection, null, 2));
console.log(`Coleção Postman escrita em ${out}`);
console.log(`Total de pastas: ${collection.item.length}`);
for (const folder of collection.item) {
  console.log(`  ${folder.name}: ${folder.item.length} pedidos`);
}
