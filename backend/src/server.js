require("dotenv").config();

const app = require("./app");
const storage = require("./services/storage");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const status = await storage.initStorage();
    if (status.mysqlConnected) {
      console.log("MySQL database connected successfully! Storage mode: mysql");
    } else {
      console.warn(
        `MySQL unavailable (${status.mysqlError}). Using explicit file-backed dev persistence (storageMode: ${status.storageMode}).`
      );
    }

    const server = app.listen(PORT, "127.0.0.1", () => {
      console.log(`Server running at http://127.0.0.1:${PORT}`);
    });

    server.on("error", (error) => {
      console.error("Server error:", error.message);
    });
  } catch (error) {
    console.error("Backend startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
