
const { pool } = require("../config/db");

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

    const [result] = await pool.execute(
      `INSERT INTO profiles
       (full_name, email, education, interests)
       VALUES (?, ?, ?, ?)`,
      [
        full_name,
        email,
        education || null,
        interests || null
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Profile created successfully",
      profileId: result.insertId
    });

  } catch (error) {
    console.error("Profile creation error:", error);

    if (error.code === "ER_DUP_ENTRY") {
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
    console.log("GET /api/profiles request received");
    console.log("Running MySQL query...");

    const [profiles] = await pool.execute(
      "SELECT * FROM profiles ORDER BY id DESC"
    );

    console.log("Query completed:", profiles.length, "profiles found");

    return res.status(200).json({
      success: true,
      profiles
    });

  } catch (error) {
    console.error("Profile retrieval error:", error);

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
