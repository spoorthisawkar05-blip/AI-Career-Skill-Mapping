const storage = require("../services/storage");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s()-]{7,18}$/;
const URL_RE = /^https?:\/\/.+/i;

function isValidPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return PHONE_RE.test(String(value || "")) && digits.length >= 7 && digits.length <= 15;
}

const getMyAccount = async (req, res) => {
  try {
    const dbConnected = storage.getStorageStatus().mongodbConnected;
    const account = await storage.getAccountForUser(req.user);
    return res.status(200).json({
      success: true,
      dbConnected,
      role: req.user.role,
      account: account || {}
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load account.", error: error.message });
  }
};

const updateMyAccount = async (req, res) => {
  try {
    const payload = req.body || {};
    const role = req.user.role;

    if (role === "student") {
      if (!payload.fullName || String(payload.fullName).trim().length < 2) {
        return res.status(400).json({ success: false, message: "Full name is required (min 2 chars)." });
      }
      if (!payload.email || !EMAIL_RE.test(String(payload.email).trim())) {
        return res.status(400).json({ success: false, message: "Valid email address is required." });
      }
      if (payload.phone && !isValidPhone(payload.phone)) {
        return res.status(400).json({ success: false, message: "Phone number must contain 7 to 15 digits." });
      }
      if (payload.graduationYear) {
        const yr = Number(payload.graduationYear);
        if (!Number.isInteger(yr) || yr < 2020 || yr > 2035) {
          return res.status(400).json({ success: false, message: "Graduation year must be between 2020 and 2035." });
        }
      }
      if (payload.placementPriorities !== undefined && !Array.isArray(payload.placementPriorities)) {
        return res.status(400).json({ success: false, message: "Placement priorities must be an array." });
      }
      if (payload.githubUrl && !URL_RE.test(String(payload.githubUrl).trim())) {
        return res.status(400).json({ success: false, message: "GitHub URL must start with http:// or https://." });
      }
      if (payload.linkedinUrl && !URL_RE.test(String(payload.linkedinUrl).trim())) {
        return res.status(400).json({ success: false, message: "LinkedIn URL must start with http:// or https://." });
      }
    } else if (role === "company") {
      if (!payload.companyName || String(payload.companyName).trim().length < 2) {
        return res.status(400).json({ success: false, message: "Company name is required." });
      }
      if (!payload.contactName || String(payload.contactName).trim().length < 2) {
        return res.status(400).json({ success: false, message: "Contact person's name is required." });
      }
      if (!payload.workEmail || !EMAIL_RE.test(String(payload.workEmail).trim())) {
        return res.status(400).json({ success: false, message: "Valid work email address is required." });
      }
      if (payload.phone && !isValidPhone(payload.phone)) {
        return res.status(400).json({ success: false, message: "Phone number must contain 7 to 15 digits." });
      }
      if (payload.websiteUrl && !URL_RE.test(String(payload.websiteUrl).trim())) {
        return res.status(400).json({ success: false, message: "Website URL must start with http:// or https://." });
      }
    } else if (role === "admin") {
      if (!payload.displayName || String(payload.displayName).trim().length < 2) {
        return res.status(400).json({ success: false, message: "Display name is required." });
      }
      if (!payload.workEmail || !EMAIL_RE.test(String(payload.workEmail).trim())) {
        return res.status(400).json({ success: false, message: "Valid work email is required." });
      }
    }

    const updated = await storage.saveAccountForUser(req.user, payload);
    return res.status(200).json({
      success: true,
      persisted: true,
      message: "Account updated successfully.",
      role,
      account: updated
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to save account." });
  }
};

module.exports = { getMyAccount, updateMyAccount };
