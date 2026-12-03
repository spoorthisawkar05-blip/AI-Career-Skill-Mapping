const storage = require("../services/storage");

const getMyAssessment = async (req, res) => {
  try {
    const assessment = await storage.getAssessment(req.user.id);
    return res.status(200).json({
      success: true,
      assessment
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load assessment.", error: error.message });
  }
};

const saveMyAssessment = async (req, res) => {
  try {
    const payload = req.body || {};
    const skillsCount = payload.skills && typeof payload.skills === "object" ? Object.keys(payload.skills).length : 0;
    const interestsCount = Array.isArray(payload.interests) ? payload.interests.length : 0;

    if (skillsCount === 0 && interestsCount === 0 && !payload.education) {
      return res.status(400).json({
        success: false,
        message: "Provide education, interests, or skills to save an assessment."
      });
    }

    const saved = await storage.saveAssessment(req.user.id, payload);
    return res.status(200).json({
      success: true,
      persisted: true,
      message: "Assessment saved successfully.",
      assessment: saved
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to save assessment." });
  }
};

module.exports = { getMyAssessment, saveMyAssessment };
