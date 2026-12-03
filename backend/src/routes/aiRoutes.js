const express = require("express");
const router = express.Router();

const { getCareerGuidance } = require("../aiService");

router.post("/career-guidance", async (req, res) => {
  try {
    const { education, skills, interests, goals } = req.body;

    const categories = [
      education,
      skills,
      interests,
      goals
    ].filter(value =>
      Array.isArray(value)
        ? value.length > 0
        : typeof value === "string" && value.trim().length > 0
    );

    if (categories.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Please provide information in at least two categories: skills, interests, education or goals.",
        recommendations: []
      });
    }

    const result = await getCareerGuidance({
      education,
      skills,
      interests,
      goals
    });

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error) {
    return res.status(502).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;