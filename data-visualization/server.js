const express = require("express");
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const MONGO_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
const MONGO_DB = process.env.MONGODB_DB || "CareerSkillMapping";
const BACKEND_API_URL = (process.env.BACKEND_API_URL || "http://127.0.0.1:5000").replace(/\/$/, "");

let mongoConnected = false;
let mongoError = null;
let mongoCollection = null;
const client = new MongoClient(MONGO_URI, { serverSelectionTimeoutMS: 2500 });

app.use(express.static(__dirname));

async function initMongo() {
  try {
    await client.connect();
    await client.db(MONGO_DB).command({ ping: 1 });
    mongoCollection = client.db(MONGO_DB).collection("student_profiles");
    mongoConnected = true;
    mongoError = null;
    console.log("MongoDB connected successfully!");
  } catch (error) {
    mongoConnected = false;
    mongoError = error.message;
    console.warn(`MongoDB unavailable (${error.message}). Data visualization will read from Backend API when available.`);
  }
}

async function fetchBackendSummary(authHeader = "") {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const headers = {};
    if (authHeader) headers.Authorization = authHeader;
    const res = await fetch(`${BACKEND_API_URL}/api/visualization/summary`, {
      headers,
      signal: controller.signal
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    service: "data-visualization",
    mongodbConnected: mongoConnected,
    mongoError,
    backendApiUrl: BACKEND_API_URL
  });
});

app.get("/api/student", async (req, res) => {
  try {
    if (req.query.demo === "sample") {
      const sample = JSON.parse(fs.readFileSync(path.join(__dirname, "data/sample-data.json"), "utf8"));
      return res.json({ ...sample, dataSource: "sample-json-demo", mongodbConnected: mongoConnected });
    }

    const authHeader = req.headers.authorization || (req.query.token ? `Bearer ${req.query.token}` : "");
    const backendData = await fetchBackendSummary(authHeader);

    if (backendData && backendData.success && (backendData.skills?.length || backendData.careers?.length)) {
      if (mongoConnected && mongoCollection) {
        await mongoCollection.replaceOne(
          { "student.name": backendData.student.name },
          { ...backendData, updatedAt: new Date().toISOString() },
          { upsert: true }
        ).catch(() => {});
      }
      return res.json({ ...backendData, mongodbConnected: mongoConnected });
    }

    if (mongoConnected && mongoCollection) {
      const student = await mongoCollection.findOne({}, { projection: { _id: 0 } });
      if (student) {
        return res.json({ ...student, dataSource: "mongodb", mongodbConnected: true });
      }
    }

    if (backendData && backendData.success) {
      return res.json({ ...backendData, mongodbConnected: mongoConnected });
    }

    return res.status(404).json({
      success: false,
      mongodbConnected: mongoConnected,
      mongoError,
      error: "No live student data available from Backend API or MongoDB yet."
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
});

async function startServer() {
  await initMongo();
  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Data Visualization Dashboard running at http://127.0.0.1:${PORT}`);
  });
}

startServer();
