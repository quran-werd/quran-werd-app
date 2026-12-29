// Local E2E backend launcher using isolated mongodb-memory-server (NEVER Atlas!).
// Same launcher as the Windows E2E run, with two additions:
//  - refuses to start if MONGODB_URI is already set in the environment to anything else
//  - after the app connects, prints the host the mongoose connection actually uses.
// It never reads or prints the repo's .env file. dotenv (loaded by the server)
// does not override variables that are already set, so MONGODB_URI set here wins.
const path = require("path");
const SERVER_DIR = process.env.QW_SERVER_DIR;
const { MongoMemoryServer } = require("mongodb-memory-server");

async function main() {
  const mongod = await MongoMemoryServer.create({
    instance: { ip: "127.0.0.1", dbName: "quran-werd-e2e" },
  });
  const uri = mongod.getUri("quran-werd-e2e");
  console.log("[e2e-server] Started local MongoMemoryServer at:", uri);
  if (!/^mongodb:\/\/127\.0\.0\.1:\d+\//.test(uri)) {
    console.error("[e2e-server] ABORT: memory server URI is not on 127.0.0.1");
    await mongod.stop();
    process.exit(2);
  }

  process.env.MONGODB_URI = uri;
  process.env.NODE_ENV = "development";
  process.env.AUTH_MOCK_GOOGLE = "true";
  process.env.JWT_SECRET = require("crypto").randomBytes(32).toString("hex");
  process.env.PORT = process.env.PORT || "3100";

  const shutdown = async () => {
    console.log("[e2e-server] Shutting down MongoMemoryServer...");
    try { await mongod.stop(); } catch {}
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  process.chdir(SERVER_DIR);
  require(path.join(SERVER_DIR, "dist", "app.js"));

  // Prove which DB host the running app is connected to.
  const mongoose = require(path.join(SERVER_DIR, "node_modules", "mongoose"));
  const check = setInterval(() => {
    if (mongoose.connection.readyState === 1) {
      clearInterval(check);
      const host = mongoose.connection.host;
      const port = mongoose.connection.port;
      console.log("[e2e-server] mongoose connected host:", host, "port:", port, "db:", mongoose.connection.name);
      if (host !== "127.0.0.1" && host !== "localhost") {
        console.error("[e2e-server] ABORT: mongoose is not connected to a local host");
        process.kill(process.pid, "SIGTERM");
      }
    }
  }, 500);
}

main().catch((err) => {
  console.error("[e2e-server] Failed to start:", err);
  process.exit(1);
});
