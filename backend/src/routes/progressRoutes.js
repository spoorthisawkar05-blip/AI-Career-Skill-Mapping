const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  getProgress,
  updateMilestones,
  addStudyLog,
  updateTargetCareer
} = require("../controllers/progressController");

const router = express.Router();

router.get("/", requireAuth, requireRole("student"), getProgress);
router.put("/milestones", requireAuth, requireRole("student"), updateMilestones);
router.post("/study-logs", requireAuth, requireRole("student"), addStudyLog);
router.put("/target-career", requireAuth, requireRole("student"), updateTargetCareer);

module.exports = router;
