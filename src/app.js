const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");
const webRoutes = require("./routes/web");
const adminRoutes = require("./routes/admin");
const authorsRoutes = require("./routes/authors");
const genresRoutes = require("./routes/genres");
const booksRoutes = require("./routes/books");
const reviewsRoutes = require("./routes/reviews");
const shelvesRoutes = require("./routes/shelves");
const listsRoutes = require("./routes/lists");
const clubsRoutes = require("./routes/clubs");
const authRoutes = require("./routes/auth");
const swaggerDocs = require("./docs/swagger");
const openapiSpec = require("./docs/openapi");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { loadUser } = require("./middleware/webAuth");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.json());
app.use(cookieParser());
app.use(loadUser);

// só URLs http(s) ou caminhos do próprio servidor podem ser capa
// para nunca criar referências file:// nas páginas
app.use((req, res, next) => {
  res.locals.capa = (url) =>
    typeof url === "string" && /^(https?:\/\/|\/)/.test(url)
      ? url
      : "/img/sem-capa.svg";
  next();
});

app.use("/", webRoutes);
app.use("/admin", adminRoutes);

app.use("/api/auth", authRoutes);
app.use("/api/authors", authorsRoutes);
app.use("/api/genres", genresRoutes);
app.use("/api/books", booksRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/shelves", shelvesRoutes);
app.use("/api/lists", listsRoutes);
app.use("/api/clubs", clubsRoutes);
swaggerDocs(app);
app.get("/api-docs.json", (req, res) => res.json(openapiSpec));
app.get('/api-docs.json', (req, res) => res.json(openapiSpec));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
