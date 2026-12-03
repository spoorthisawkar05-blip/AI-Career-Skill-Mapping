const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const { getInterviewPrep, saveInterviewPrep } = require("../controllers/interviewPrepController");

const router = express.Router();

router.get("/", requireAuth, requireRole("student"), getInterviewPrep);
router.put("/", requireAuth, requireRole("student"), saveInterviewPrep);

module.exports = router;
