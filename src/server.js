require("dotenv").config();
const http = require("http");
const app = require("./app");
const { initSocket } = require("./realtime");

const PORT = process.env.PORT || 3000;

// o mesmo servidor HTTP serve a API REST e o WebSocket do chat
const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`Servidor a correr em http://localhost:${PORT}`);
  console.log(`Documentação Swagger em http://localhost:${PORT}/api-docs`);
});
