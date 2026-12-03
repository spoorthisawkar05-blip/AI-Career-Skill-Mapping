const storage = require("../services/storage");

const VALID_STATUSES = new Set(["Saved", "Applied", "Shortlisted", "Interviewing", "Offer", "Rejected"]);

const getApplications = async (req, res) => {
  try {
    const dbConnected = storage.getStorageStatus().mongodbConnected;
    const applications = await storage.listApplications(req.user.id);
    if (applications === null) {
      return res.status(200).json({
        success: true,
        dbConnected: false,
        isDemoData: true,
        applications: []
      });
    }
    return res.status(200).json({
      success: true,
      dbConnected,
      isDemoData: false,
      applications
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      dbConnected: false,
      message: error.message
    });
  }
};

const createApplication = async (req, res) => {
  try {
    const { companyName, roleTitle, sourceType, status, deadline, notes, postingId } = req.body || {};
    if (!companyName || String(companyName).trim().length < 2) {
      return res.status(400).json({ success: false, message: "Company name is required." });
    }
    if (!roleTitle || String(roleTitle).trim().length < 2) {
      return res.status(400).json({ success: false, message: "Role title is required." });
    }
    if (status && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ success: false, message: "Invalid application status." });
    }

    const application = await storage.createApplication(req.user.id, {
      companyName,
      roleTitle,
      sourceType,
      status: status || "Applied",
      deadline,
      notes,
      postingId
    });
    return res.status(201).json({ success: true, persisted: true, application });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      persisted: false,
      dbConnected: storage.getStorageStatus().mongodbConnected,
      message: error.message
    });
  }
};

const patchApplication = async (req, res) => {
  try {
    const { status, notes, deadline } = req.body || {};
    if (status && !VALID_STATUSES.has(status)) {
      return res.status(400).json({ success: false, message: "Invalid application status." });
    }
    const updated = await storage.updateApplication(req.user.id, req.params.id, { status, notes, deadline });
    if (!updated) {
      return res.status(404).json({ success: false, message: "Application not found." });
    }
    return res.status(200).json({ success: true, persisted: true, application: updated });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      persisted: false,
      dbConnected: storage.getStorageStatus().mongodbConnected,
      message: error.message
    });
  }
};

const removeApplication = async (req, res) => {
  try {
    const deleted = await storage.deleteApplication(req.user.id, req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Application not found." });
    }
    return res.status(200).json({ success: true, persisted: true, message: "Application removed." });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      persisted: false,
      dbConnected: storage.getStorageStatus().mongodbConnected,
      message: error.message
    });
  }
};

module.exports = { getApplications, createApplication, patchApplication, removeApplication };
