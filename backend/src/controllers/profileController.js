const storage = require("../services/storage");

const createProfile = async (req, res) => {
  try {
    const { full_name, email, education, interests } = req.body;

    if (!full_name || !email) {
      return res.status(400).json({
        success: false,
        message: "Full name and email are required"
      });
    }

    const profileId = await storage.createLegacyProfile({
      full_name,
      email,
      education,
      interests
    });

    return res.status(201).json({
      success: true,
      message: "Profile created successfully",
      profileId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create profile"
    });
  }
};

const getProfiles = async (_req, res) => {
  try {
    const profiles = await storage.getLegacyProfiles();
    return res.status(200).json({
      success: true,
      profiles
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to retrieve profiles"
    });
  }
};

module.exports = {
  createProfile,
  getProfiles
};
