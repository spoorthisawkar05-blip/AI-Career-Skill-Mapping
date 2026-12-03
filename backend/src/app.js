const express = require("express");
const cors = require("cors");
const { verifyMongoStatus } = require("./config/db");
const { checkAiHealth } = require("./services/aiBridge");
const storage = require("./services/storage");

const profileRoutes = require("./routes/profileRoutes");
const authRoutes = require("./routes/authRoutes");
const accountRoutes = require("./routes/accountRoutes");
const assessmentRoutes = require("./routes/assessmentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const progressRoutes = require("./routes/progressRoutes");
const roleRoutes = require("./routes/roleRoutes");
const visualizationRoutes = require("./routes/visualizationRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const interviewPrepRoutes = require("./routes/interviewPrepRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/profiles", profileRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);
app.use("/api/assessments", assessmentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/visualization", visualizationRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/interview-prep", interviewPrepRoutes);
app.use("/api/student-dashboard", dashboardRoutes);
app.use("/api", roleRoutes);

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to AI Career & Skill Mapping Backend (MongoDB)"
  });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Career & Skill Mapping API is running",
    status: "healthy"
  });
});

app.get("/api/health/services", async (_req, res) => {
  const [mongodb, aiEngine] = await Promise.all([
    verifyMongoStatus(),
    checkAiHealth()
  ]);
  const storageStatus = storage.getStorageStatus();
  res.status(200).json({
    success: true,
    backend: { healthy: true, storageMode: storageStatus.storageMode },
    mongodb,
    aiEngine
  });
});

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

module.exports = app;
