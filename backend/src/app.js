
const express = require("express");
const cors = require("cors");
const profileRoutes = require("./routes/profileRoutes");
const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/profiles", profileRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "Welcome to AI Career & Skill Mapping Backend"
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI Career & Skill Mapping API is running",
    status: "healthy"
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

module.exports = app;
