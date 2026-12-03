const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const { getStudentDashboard } = require("../controllers/dashboardController");

const router = express.Router();

router.get("/", requireAuth, requireRole("student"), getStudentDashboard);

module.exports = router;
