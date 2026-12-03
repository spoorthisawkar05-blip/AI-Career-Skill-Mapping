const {
  CAREER_META,
  FRONTEND_ID_TO_CAREER_TITLE,
  buildAiStudentPayload,
  callAiEngine,
  mapSkillsToAiArray,
  transformRecommendation
} = require("../services/aiBridge");
const storage = require("../services/storage");

const getRecommendations = async (req, res) => {
  try {
    const body = req.body || {};
    const storedAccount = req.user ? await storage.getAccountForUser(req.user) : null;
    const storedAssessment = req.user ? await storage.getAssessment(req.user.id) : null;
    const overrides = await storage.getCareerOverrides();

    const mergedInput = {
      profile: body.profile || storedAccount || {},
      skills: body.skills && Object.keys(body.skills).length ? body.skills : storedAssessment?.skills || {},
      interests: Array.isArray(body.interests) && body.interests.length ? body.interests : storedAssessment?.interests || [],
      goals: body.goals
    };

    const aiPayload = buildAiStudentPayload(mergedInput);
    const { ok, status, data } = await callAiEngine("/api/career-guidance", aiPayload);

    if (!ok) {
      return res.status(status === 400 ? 400 : 502).json({
        success: false,
        engineSource: "python-ai-engine",
        message: data?.message || "AI Engine could not generate recommendations."
      });
    }

    const weeklyHours = Number(mergedInput.profile?.weeklyHours || storedAssessment?.weeklyHours || 6);
    const recommendations = (data.recommendations || []).map((rec) =>
      transformRecommendation(rec, weeklyHours, overrides)
    );

    return res.status(200).json({
      success: true,
      engineSource: "python-ai-engine",
      scoreNote: data.score_note,
      studentProfileSummary: data.student_profile_summary,
      recommendations
    });
  } catch (error) {
    return res.status(502).json({
      success: false,
      engineSource: "unavailable",
      message: `Python AI Engine unavailable: ${error.message}`
    });
  }
};

const getSkillGap = async (req, res) => {
  try {
    const body = req.body || {};
    const storedAssessment = req.user ? await storage.getAssessment(req.user.id) : null;
    const rawSkills = body.skills && Object.keys(body.skills).length ? body.skills : storedAssessment?.skills || {};
    const careerId = body.careerId || "fullstack-dev";
    const careerTitle = body.career_title || FRONTEND_ID_TO_CAREER_TITLE[careerId] || "Software Developer";
    const aiSkills = mapSkillsToAiArray(rawSkills);

    const { ok, status, data } = await callAiEngine("/api/skill-gap", {
      skills: aiSkills,
      career_title: careerTitle
    });

    if (!ok) {
      return res.status(status === 400 ? 400 : 502).json({
        success: false,
        engineSource: "python-ai-engine",
        message: data?.message || "Skill-gap analysis failed."
      });
    }

    const meta = CAREER_META[data.career_title] || {
      id: careerId,
      icon: "🎯",
      domain: "Technology",
      title: data.career_title
    };

    const mastered = (data.existing_skills || []).map((name) => ({
      skillId: name,
      name,
      current: 80,
      targetLevel: 75,
      gap: 0,
      weight: 2
    }));

    const missing = (data.missing_skills || []).map((name) => ({
      skillId: name,
      name,
      current: 20,
      targetLevel: 75,
      gap: 55,
      weight: 3
    }));

    const strengthen = [];
    const radarAxes = [...mastered, ...missing].slice(0, 6).map((s) => ({
      label: s.name,
      current: s.current,
      target: s.targetLevel
    }));

    const currentMatch = Math.round(Number(data.skill_coverage_percentage || 0));
    const projectedMatch = Math.min(100, currentMatch + Math.min(3, missing.length) * 14);

    return res.status(200).json({
      success: true,
      engineSource: "python-ai-engine",
      analysis: {
        career: { id: meta.id, title: data.career_title, icon: meta.icon, domain: meta.domain },
        currentMatch,
        projectedMatch,
        topPriorityGaps: missing.slice(0, 3),
        mastered,
        strengthen,
        missing,
        radarAxes,
        aiRaw: data
      }
    });
  } catch (error) {
    return res.status(502).json({
      success: false,
      engineSource: "unavailable",
      message: `Python AI Engine unavailable: ${error.message}`
    });
  }
};

const getRoadmap = async (req, res) => {
  try {
    const body = req.body || {};
    const storedAssessment = req.user ? await storage.getAssessment(req.user.id) : null;
    const storedProgress = req.user ? await storage.getProgressState(req.user.id) : null;

    const rawSkills = body.skills && Object.keys(body.skills).length ? body.skills : storedAssessment?.skills || {};
    const careerId = body.careerId || storedProgress?.targetCareerId || "fullstack-dev";
    const careerTitle = body.career_title || FRONTEND_ID_TO_CAREER_TITLE[careerId] || "Software Developer";
    const weeklyHours = Math.max(1, Number(body.weeklyHours || storedAssessment?.weeklyHours || 6));
    const completedSet = new Set(
      Array.isArray(body.completedMilestones) ? body.completedMilestones : storedProgress?.completedMilestones || []
    );

    const { ok, status, data } = await callAiEngine("/api/roadmap", {
      skills: mapSkillsToAiArray(rawSkills),
      career_title: careerTitle
    });

    if (!ok) {
      return res.status(status === 400 ? 400 : 502).json({
        success: false,
        engineSource: "python-ai-engine",
        message: data?.message || "Roadmap generation failed."
      });
    }

    const meta = CAREER_META[data.career_title] || { id: careerId, icon: "🗺️", title: data.career_title };

    let runningHours = 0;
    const stepItems = [];

    for (const s of data.completed_skills || []) {
      const skillSlug = String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const id = `ai-${meta.id}-${skillSlug}`;
      stepItems.push({
        id,
        phase: "Phase 1 · Covered Foundations",
        title: `${s} (Foundation Covered)`,
        skillId: s,
        hours: 4,
        adjustedHours: 4,
        resourceType: "Review Check",
        description: `Already present in your profile skills for ${data.career_title}.`,
        currentSkillLevel: 80,
        targetSkillLevel: 75,
        isSkillReady: true,
        isCompleted: completedSet.has(id),
        weekWindow: "Week 1",
        statusLabel: completedSet.has(id) ? "Completed" : "Review / Fast-Track"
      });
    }

    for (const item of data.roadmap || []) {
      const skillSlug = String(item.skill).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const id = `ai-${meta.id}-${skillSlug}`;
      const estHours = 10;
      const startWeek = Math.floor(runningHours / weeklyHours) + 1;
      runningHours += estHours;
      const endWeek = Math.max(startWeek, Math.ceil(runningHours / weeklyHours));
      const isCompleted = completedSet.has(id);

      stepItems.push({
        id,
        phase: item.step <= 2 ? "Phase 2 · Core Skill Building" : "Phase 3 · Applied Projects",
        title: `Learn ${item.skill}`,
        skillId: item.skill,
        hours: estHours,
        adjustedHours: estHours,
        resourceType: item.project_idea || "Guided Mini-Project",
        description: `${item.activity} Project idea: ${item.project_idea}`,
        currentSkillLevel: isCompleted ? 75 : 20,
        targetSkillLevel: 75,
        isSkillReady: isCompleted,
        isCompleted,
        weekWindow: startWeek === endWeek ? `Week ${startWeek}` : `Weeks ${startWeek}–${endWeek}`,
        statusLabel: isCompleted ? "Completed" : "Priority Build"
      });
    }

    const phasesMap = new Map();
    for (const item of stepItems) {
      if (!phasesMap.has(item.phase)) phasesMap.set(item.phase, []);
      phasesMap.get(item.phase).push(item);
    }

    const completedCount = stepItems.filter((i) => i.isCompleted).length;

    return res.status(200).json({
      success: true,
      engineSource: "python-ai-engine",
      roadmap: {
        career: { id: meta.id, title: data.career_title, icon: meta.icon },
        phases: [...phasesMap.entries()].map(([phaseName, items]) => ({ phaseName, items })),
        totalMilestones: stepItems.length,
        completedCount,
        completionPct: stepItems.length ? Math.round((completedCount / stepItems.length) * 100) : 0,
        totalEstimatedHours: runningHours,
        totalWeeks: Math.max(1, Math.ceil(runningHours / weeklyHours)),
        aiRaw: data
      }
    });
  } catch (error) {
    return res.status(502).json({
      success: false,
      engineSource: "unavailable",
      message: `Python AI Engine unavailable: ${error.message}`
    });
  }
};

module.exports = { getRecommendations, getSkillGap, getRoadmap };
