
const express = require("express");
const cors = require("cors");

const profileRoutes = require("./routes/profileRoutes");
const aiRoutes = require("./routes/aiRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use("/api/profiles", profileRoutes);
app.use("/api", aiRoutes);

// Home Route
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to AI Career & Skill Mapping Backend"
  });
});

// Health Check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Career & Skill Mapping API is running",
    status: "healthy"
  });
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

module.exports = app;
