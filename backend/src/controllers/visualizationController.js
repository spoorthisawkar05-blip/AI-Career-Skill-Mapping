const { buildAiStudentPayload, callAiEngine } = require("../services/aiBridge");
const storage = require("../services/storage");

const getVisualizationSummary = async (req, res) => {
  try {
    const userId = req.user?.id || req.query.userId || null;
    const snapshot = await storage.getLatestStudentSnapshot(userId);
    const profile = snapshot.profile || {};
    const assessment = snapshot.assessment || {};
    const progress = snapshot.progress || {};

    const skillEntries = Object.entries(assessment.skills || {});
    const skills = skillEntries.slice(0, 8).map(([name, val]) => ({
      name: name.replace(/-/g, " "),
      proficiency: Number(val) || 0,
      required: 75
    }));

    const completedCount = (progress.completedMilestones || []).length;
    const totalMilestonesEst = Math.max(completedCount, 5);
    const completedPct = Math.min(100, Math.round((completedCount / totalMilestonesEst) * 100));

    let careers = [];
    let topTitle = "Assessment Pending";
    let recommendationMessage = "Complete your skills assessment and connect the AI Engine to generate personalized career recommendations.";
    let aiEngineUsed = false;

    if (skillEntries.length > 0 || (assessment.interests || []).length > 0) {
      try {
        const aiPayload = buildAiStudentPayload({
          profile,
          skills: assessment.skills || {},
          interests: assessment.interests || []
        });
        const aiRes = await callAiEngine("/api/career-guidance", aiPayload);
        if (aiRes.ok && Array.isArray(aiRes.data?.recommendations) && aiRes.data.recommendations.length) {
          aiEngineUsed = true;
          careers = aiRes.data.recommendations.map((r) => ({
            name: r.career_title,
            match: Math.round(Number(r.match_score || 0))
          }));
          const top = aiRes.data.recommendations[0];
          topTitle = top.career_title;
          recommendationMessage = (top.explanation || []).join(" ") || top.description;
        }
      } catch {
        aiEngineUsed = false;
      }
    }

    const topMatch = careers[0]?.match || 0;
    const storageStatus = storage.getStorageStatus();

    return res.status(200).json({
      success: true,
      dataSource: "backend-api",
      storageMode: storageStatus.storageMode,
      aiEngineUsed,
      student: {
        name: profile.fullName || "Student Explorer",
        careerMatch: topMatch,
        learningProgress: completedPct
      },
      skills,
      careers,
      learning: {
        completed: completedPct,
        remaining: Math.max(0, 100 - completedPct)
      },
      recommendation: topTitle,
      recommendationMessage,
      studyLogsCount: (progress.studyLogs || []).length
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to build visualization summary.",
      error: error.message
    });
  }
};

module.exports = { getVisualizationSummary };
