const {
  FRONTEND_ID_TO_CAREER_TITLE,
  buildAiStudentPayload,
  callAiEngine,
  mapSkillsToAiArray,
  transformRecommendation
} = require("../services/aiBridge");
const { ROLE_INTERVIEW_TOPICS } = require("./interviewPrepController");
const storage = require("../services/storage");

function computeProfileCompletion(profile = {}) {
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.email?.trim()),
    Boolean(profile.phone?.trim()),
    Boolean(profile.institution?.trim()),
    Boolean(profile.education?.trim()),
    Boolean(profile.fieldStudy?.trim()),
    Boolean(String(profile.graduationYear || profile.yearTerm || "").trim()),
    Boolean(profile.experienceLevel?.trim()),
    Boolean(profile.learningGoal?.trim() || profile.bio?.trim()),
    Boolean(Array.isArray(profile.placementPriorities) && profile.placementPriorities.length > 0)
  ];
  const filled = checks.filter(Boolean).length;
  return {
    filledCount: filled,
    totalCount: checks.length,
    pct: Math.round((filled / checks.length) * 100)
  };
}

const getStudentDashboard = async (req, res) => {
  try {
    const status = storage.getStorageStatus();
    const dbConnected = status.mongodbConnected;

    const [profile, assessment, progress, applications, prep, postings, overrides] = await Promise.all([
      storage.getAccountForUser(req.user),
      storage.getAssessment(req.user.id),
      storage.getProgressState(req.user.id),
      storage.listApplications(req.user.id),
      storage.getInterviewPrep(req.user.id),
      storage.listCompanyPostings(),
      storage.getCareerOverrides()
    ]);

    const safeProfile = profile || {
      fullName: req.user.fullName || "",
      email: req.user.email || "",
      preferredDomain: "Still Exploring",
      weeklyHours: 6
    };

    const profileCompletion = computeProfileCompletion(safeProfile);
    const skillsMap = assessment?.skills || {};
    const skillsCount = Object.keys(skillsMap).length;
    const interests = assessment?.interests || [];
    const targetCareerId = progress?.targetCareerId || "fullstack-dev";
    const targetCareerTitle = FRONTEND_ID_TO_CAREER_TITLE[targetCareerId] || "Software Developer";

    let aiSummary = {
      engineSource: "unavailable",
      hasAssessment: skillsCount > 0 || interests.length > 0,
      topCareerTitle: targetCareerTitle,
      matchScore: null,
      recommendations: [],
      skillGap: null,
      roadmap: null
    };

    if (aiSummary.hasAssessment) {
      try {
        const aiPayload = buildAiStudentPayload({
          profile: safeProfile,
          skills: skillsMap,
          interests
        });
        const [recRes, gapRes, roadRes] = await Promise.all([
          callAiEngine("/api/career-guidance", aiPayload),
          callAiEngine("/api/skill-gap", { skills: mapSkillsToAiArray(skillsMap), career_title: targetCareerTitle }),
          callAiEngine("/api/roadmap", { skills: mapSkillsToAiArray(skillsMap), career_title: targetCareerTitle })
        ]);

        if (recRes.ok && Array.isArray(recRes.data?.recommendations)) {
          const transformed = recRes.data.recommendations.map((r) =>
            transformRecommendation(r, Number(safeProfile.weeklyHours || 6), overrides)
          );
          const matchedTarget = transformed.find((r) => r.career.id === targetCareerId) || transformed[0];
          aiSummary = {
            ...aiSummary,
            engineSource: "python-ai-engine",
            topCareerTitle: matchedTarget?.career?.title || targetCareerTitle,
            matchScore: matchedTarget?.matchScore ?? null,
            recommendations: transformed.slice(0, 3)
          };
        }
        if (gapRes.ok) {
          aiSummary.skillGap = gapRes.data;
        }
        if (roadRes.ok) {
          aiSummary.roadmap = roadRes.data;
        }
      } catch {
        aiSummary.engineSource = "unavailable";
      }
    }

    const appList = Array.isArray(applications) ? applications : [];
    const applicationStats = {
      total: appList.length,
      saved: appList.filter((a) => a.status === "Saved").length,
      applied: appList.filter((a) => a.status === "Applied" || a.status === "Shortlisted").length,
      interviewing: appList.filter((a) => a.status === "Interviewing").length,
      offers: appList.filter((a) => a.status === "Offer").length
    };

    const topics = ROLE_INTERVIEW_TOPICS[targetCareerTitle] || ROLE_INTERVIEW_TOPICS["Software Developer"];
    const completedTopics = prep?.completedTopics || [];

    const recentActivity = [
      ...(progress?.studyLogs || []).slice(0, 4).map((l) => ({
        type: "study",
        title: `Studied ${l.topic}`,
        meta: `+${l.hours}h · ${l.date}`,
        date: l.date
      })),
      ...appList.slice(0, 4).map((a) => ({
        type: "application",
        title: `${a.status}: ${a.roleTitle} at ${a.companyName}`,
        meta: a.sourceType,
        date: (a.updatedAt || "").slice(0, 10)
      }))
    ].slice(0, 6);

    const recommendedNextActions = [];
    if (!safeProfile.onboardingCompleted || profileCompletion.pct < 80) {
      recommendedNextActions.push({
        title: safeProfile.onboardingCompleted
          ? "Complete your Student Account details"
          : "Complete 6-Step Student Onboarding",
        detail: `Profile is ${profileCompletion.pct}% complete—set degree, branch, graduation year, and placement priorities.`,
        route: safeProfile.onboardingCompleted ? "account" : "onboarding"
      });
    }
    if (!aiSummary.hasAssessment) {
      recommendedNextActions.push({
        title: "Take the 5-Step Career & Skill Assessment",
        detail: "Unlock live Python AI Engine career matches and skill-gap diagnostics.",
        route: "assessment"
      });
    }
    if (aiSummary.skillGap?.missing_skills?.length) {
      recommendedNextActions.push({
        title: `Close top skill gap: ${aiSummary.skillGap.missing_skills[0]}`,
        detail: `${aiSummary.skillGap.skills_remaining} required skills remaining for ${targetCareerTitle}.`,
        route: "skill-gap"
      });
    }
    if (completedTopics.length < topics.length) {
      recommendedNextActions.push({
        title: "Practice role-specific Interview Prep",
        detail: `${completedTopics.length}/${topics.length} prep topics checked for ${targetCareerTitle}.`,
        route: "interview-prep"
      });
    }
    if (appList.length === 0) {
      recommendedNextActions.push({
        title: "Track your first placement/internship application",
        detail: "Explore approved campus postings or log an off-campus application.",
        route: "dashboard"
      });
    }

    const approvedOpportunities = (postings || []).filter((p) => p.status === "Approved");

    return res.status(200).json({
      success: true,
      dbConnected,
      isDemoData: !dbConnected,
      storageMode: status.storageMode,
      profile: safeProfile,
      profileCompletion,
      assessment: {
        completed: Boolean(assessment?.completed),
        skillsCount,
        interestsCount: interests.length,
        skills: skillsMap,
        interests
      },
      progress: {
        targetCareerId,
        targetCareerTitle,
        completedMilestones: progress?.completedMilestones || [],
        studyLogsCount: (progress?.studyLogs || []).length
      },
      aiSummary,
      applications: appList,
      applicationStats,
      interviewPrep: {
        completedTopicsCount: completedTopics.length,
        totalTopics: topics.length,
        confidenceRating: prep?.confidenceRating ?? 3,
        lastPracticedAt: prep?.lastPracticedAt || null
      },
      opportunities: approvedOpportunities,
      recentActivity,
      recommendedNextActions
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load student dashboard overview.",
      error: error.message
    });
  }
};

module.exports = { getStudentDashboard };
