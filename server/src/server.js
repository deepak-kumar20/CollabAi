const http = require("http");
const { Server } = require("socket.io");

const env = require("./config/env");
const connectDB = require("./config/db");
const app = require("./app");
const registerSocketHandlers = require("./sockets");

async function start() {
  await connectDB();

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: { origin: env.clientUrl },
  });

  app.set("io", io);

  registerSocketHandlers(io);

  server.listen(env.port, () => {
    console.log(
      `[server] running on http://localhost:${env.port} (${env.nodeEnv})`,
    );
  });

  const shutdown = (signal) => {
    console.log(`[server] ${signal} received, shutting down...`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    console.error("[server] unhandledRejection:", reason);
  });
}

start();
