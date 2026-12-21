require("dotenv").config();
const { defineConfig } = require("drizzle-kit");

const url = new URL(process.env.DATABASE_URL);

module.exports = defineConfig({
  dialect: "mysql",
  schema: "./src/db/schema.js",
  out: "./drizzle",
  dbCredentials: {
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace("/", ""),
    allowPublicKeyRetrieval: true,
  },
});
