const fs = require("fs");
const path = require("path");
const spec = require("../src/docs/openapi");

fs.mkdirSync(path.join(__dirname, "..", "docs"), { recursive: true });
fs.writeFileSync(
  path.join(__dirname, "..", "docs", "openapi.json"),
  JSON.stringify(spec, null, 2) + "\n",
);
console.log("docs/openapi.json atualizado");
