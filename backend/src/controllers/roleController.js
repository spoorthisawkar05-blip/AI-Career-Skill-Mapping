const storage = require("../services/storage");

const getCompanyPostings = async (req, res) => {
  try {
    const postings = await storage.listCompanyPostings();
    const visible =
      req.user.role === "student"
        ? postings.filter((p) => p.status === "Approved")
        : req.user.role === "company"
          ? postings.filter((p) => !p.ownerUserId || p.ownerUserId === req.user.id)
          : postings;

    return res.status(200).json({ success: true, postings: visible });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load postings.", error: error.message });
  }
};

const addCompanyPosting = async (req, res) => {
  try {
    const { title, domain, workMode, requiredSkills } = req.body || {};
    if (!title || String(title).trim().length < 3) {
      return res.status(400).json({ success: false, message: "Role title is required (min 3 chars)." });
    }
    if (!Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      return res.status(400).json({ success: false, message: "At least one required skill is needed." });
    }
    const post = await storage.createCompanyPosting({
      ownerUserId: req.user.id,
      title: String(title).trim(),
      domain: domain || "Software & Cloud",
      workMode: workMode || "Hybrid",
      requiredSkills
    });
    return res.status(201).json({ success: true, posting: post });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to create posting." });
  }
};

const removeCompanyPosting = async (req, res) => {
  try {
    const result = await storage.deleteCompanyPosting(req.params.id, req.user);
    if (!result.found) {
      return res.status(404).json({ success: false, message: "Posting not found." });
    }
    if (result.forbidden) {
      return res.status(403).json({ success: false, message: "You can only delete your own postings." });
    }
    return res.status(200).json({ success: true, message: "Posting removed." });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to remove posting." });
  }
};

const getAdminOverview = async (_req, res) => {
  try {
    const [postings, adminSkills, careerOverrides] = await Promise.all([
      storage.listCompanyPostings(),
      storage.listPlatformSkills(),
      storage.getCareerOverrides()
    ]);
    return res.status(200).json({
      success: true,
      storage: storage.getStorageStatus(),
      postings,
      adminSkills,
      careerOverrides
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load admin overview.", error: error.message });
  }
};

const setPostingStatus = async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!["Approved", "Pending Review", "Archived"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid posting status." });
    }
    const updated = await storage.updatePostingStatus(req.params.id, status);
    if (!updated) {
      return res.status(404).json({ success: false, message: "Posting not found." });
    }
    return res.status(200).json({ success: true, message: `Posting marked as ${status}.` });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update posting status.", error: error.message });
  }
};

const addAdminSkill = async (req, res) => {
  try {
    const { name, category } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ success: false, message: "Skill name is required." });
    }
    const cleanName = String(name).trim();
    const id = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const skill = await storage.addPlatformSkill(
      { id, name: cleanName, category: category || "Programming & Web" },
      req.user.id
    );
    return res.status(201).json({ success: true, skill });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ success: false, message: "Skill already exists." });
    }
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to add skill." });
  }
};

const removeAdminSkill = async (req, res) => {
  try {
    await storage.removePlatformSkill(req.params.id);
    return res.status(200).json({ success: true, message: "Skill removed." });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to remove skill." });
  }
};

const setCareerOutlookOverride = async (req, res) => {
  try {
    const { outlookLabel } = req.body || {};
    if (!outlookLabel) {
      return res.status(400).json({ success: false, message: "outlookLabel is required." });
    }
    const careerOverrides = await storage.setCareerOverride(req.params.careerId, outlookLabel);
    return res.status(200).json({ success: true, careerOverrides });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to update career override." });
  }
};

const getPlatformTaxonomy = async (_req, res) => {
  try {
    const [adminSkills, careerOverrides] = await Promise.all([
      storage.listPlatformSkills(),
      storage.getCareerOverrides()
    ]);
    return res.status(200).json({ success: true, adminSkills, careerOverrides });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load taxonomy.", error: error.message });
  }
};

module.exports = {
  getCompanyPostings,
  addCompanyPosting,
  removeCompanyPosting,
  getAdminOverview,
  setPostingStatus,
  addAdminSkill,
  removeAdminSkill,
  setCareerOutlookOverride,
  getPlatformTaxonomy
};
