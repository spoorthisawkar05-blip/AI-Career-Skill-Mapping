
const Profile = require("../models/profileModel");

// Create a new profile
const createProfile = async (req, res) => {
  try {
    const { full_name, email, education, interests } = req.body;

    if (!full_name || !email) {
      return res.status(400).json({
        success: false,
        message: "Full name and email are required"
      });
    }

    const profile = await Profile.create({
      full_name,
      email,
      education,
      interests
    });

    return res.status(201).json({
      success: true,
      message: "Profile created successfully",
      profile
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create profile",
      error: error.message
    });
  }
};

// Get all profiles
const getProfiles = async (req, res) => {
  try {
    const profiles = await Profile.find().sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      profiles
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve profiles",
      error: error.message
    });
  }
};

module.exports = {
  createProfile,
  getProfiles
};
