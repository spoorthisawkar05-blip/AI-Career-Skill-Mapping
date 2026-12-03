const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const { getMyAssessment, saveMyAssessment } = require("../controllers/assessmentController");

const router = express.Router();

router.get("/me", requireAuth, requireRole("student"), getMyAssessment);
router.post("/", requireAuth, requireRole("student"), saveMyAssessment);

module.exports = router;
