const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const { getRecommendations, getSkillGap, getRoadmap } = require("../controllers/aiController");
const { checkAiHealth } = require("../services/aiBridge");

const router = express.Router();

router.get("/health", async (_req, res) => {
  const status = await checkAiHealth();
  res.status(status.reachable ? 200 : 503).json({ success: status.reachable, ...status });
});

router.post("/recommendations", requireAuth, requireRole("student", "admin"), getRecommendations);
router.post("/skill-gap", requireAuth, requireRole("student"), getSkillGap);
router.post("/roadmap", requireAuth, requireRole("student"), getRoadmap);

module.exports = router;
