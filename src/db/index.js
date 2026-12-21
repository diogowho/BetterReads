require("dotenv").config();
const mysql = require("mysql2/promise");
const { drizzle } = require("drizzle-orm/mysql2");
const schema = require("./schema");

// converte a DATABASE_URL num objeto de configuração e ativa a recuperação
// da chave pública para autenticar com caching_sha2_password
// numa connection local sem TLS
const url = new URL(process.env.DATABASE_URL);
const pool = mysql.createPool({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.replace("/", ""),
  allowPublicKeyRetrieval: true,
});

const db = drizzle(pool, { schema, mode: "default" });

module.exports = db;
