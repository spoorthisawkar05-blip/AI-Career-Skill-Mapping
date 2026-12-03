const axios = require("axios");

const getCareerGuidance = async (studentData) => {
  try {
    const response = await axios.post(
      `${process.env.AI_ENGINE_URL}/api/career-guidance`,
      studentData,
      {
        headers: {
          "Content-Type": "application/json"
        },
        timeout: 30000
      }
    );

    return response.data;

  } catch (error) {
    console.error(
      "AI Engine connection failed:",
      error.response?.data || error.message
    );

    throw new Error("Unable to get career guidance from AI Engine");
  }
};

module.exports = { getCareerGuidance };