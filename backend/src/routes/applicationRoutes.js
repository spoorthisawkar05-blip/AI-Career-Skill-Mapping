const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  getApplications,
  createApplication,
  patchApplication,
  removeApplication
} = require("../controllers/applicationController");

const router = express.Router();

router.get("/", requireAuth, requireRole("student"), getApplications);
router.post("/", requireAuth, requireRole("student"), createApplication);
router.patch("/:id", requireAuth, requireRole("student"), patchApplication);
router.delete("/:id", requireAuth, requireRole("student"), removeApplication);

module.exports = router;
