const express = require("express");
const { requireAuth, requireRole } = require("../middleware/auth");
const {
  getCompanyPostings,
  addCompanyPosting,
  removeCompanyPosting,
  getAdminOverview,
  setPostingStatus,
  addAdminSkill,
  removeAdminSkill,
  setCareerOutlookOverride,
  getPlatformTaxonomy
} = require("../controllers/roleController");

const router = express.Router();

router.get("/skills/catalog", getPlatformTaxonomy);

router.get("/company/postings", requireAuth, getCompanyPostings);
router.post("/company/postings", requireAuth, requireRole("company", "admin"), addCompanyPosting);
router.delete("/company/postings/:id", requireAuth, requireRole("company", "admin"), removeCompanyPosting);

router.get("/admin/overview", requireAuth, requireRole("admin"), getAdminOverview);
router.patch("/admin/postings/:id/status", requireAuth, requireRole("admin"), setPostingStatus);
router.post("/admin/skills", requireAuth, requireRole("admin"), addAdminSkill);
router.delete("/admin/skills/:id", requireAuth, requireRole("admin"), removeAdminSkill);
router.put("/admin/career-overrides/:careerId", requireAuth, requireRole("admin"), setCareerOutlookOverride);

module.exports = router;
