const storage = require("../services/storage");

const getProgress = async (req, res) => {
  try {
    const progress = await storage.getProgressState(req.user.id);
    return res.status(200).json({ success: true, progress });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to load progress.", error: error.message });
  }
};

const updateMilestones = async (req, res) => {
  try {
    const { completedMilestones, milestoneId, linkedSkillId, completed } = req.body || {};
    const current = await storage.getProgressState(req.user.id);
    let nextCompleted;
    let shouldBoostSkill = false;

    if (Array.isArray(completedMilestones)) {
      nextCompleted = [...new Set(completedMilestones)];
      shouldBoostSkill = Boolean(completed && linkedSkillId);
    } else if (milestoneId) {
      const set = new Set(current.completedMilestones || []);
      if (set.has(milestoneId)) {
        set.delete(milestoneId);
      } else {
        set.add(milestoneId);
        shouldBoostSkill = Boolean(linkedSkillId);
      }
      nextCompleted = [...set];
    } else {
      nextCompleted = [...(current.completedMilestones || [])];
    }

    if (shouldBoostSkill && linkedSkillId) {
      const assessment = await storage.getAssessment(req.user.id);
      if (assessment) {
        const nextSkills = { ...(assessment.skills || {}) };
        nextSkills[linkedSkillId] = Math.min(95, Number(nextSkills[linkedSkillId] || 25) + 8);
        await storage.saveAssessment(req.user.id, { ...assessment, skills: nextSkills });
      }
    }

    const progress = await storage.saveProgressState(req.user.id, { completedMilestones: nextCompleted });
    return res.status(200).json({ success: true, persisted: true, progress });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to update milestones." });
  }
};

const addStudyLog = async (req, res) => {
  try {
    const { topic, hours, date, skillId } = req.body || {};
    if (!topic || String(topic).trim().length < 2) {
      return res.status(400).json({ success: false, message: "Study topic is required." });
    }
    const hrs = Number(hours);
    if (!hrs || hrs <= 0 || hrs > 24) {
      return res.status(400).json({ success: false, message: "Study hours must be between 0.1 and 24." });
    }

    const current = await storage.getProgressState(req.user.id);
    const log = {
      id: `log-${Date.now()}`,
      date: date || new Date().toISOString().slice(0, 10),
      topic: String(topic).trim(),
      hours: hrs,
      skillId: skillId || ""
    };

    if (log.skillId) {
      const assessment = await storage.getAssessment(req.user.id);
      if (assessment) {
        const nextSkills = { ...(assessment.skills || {}) };
        nextSkills[log.skillId] = Math.min(98, Number(nextSkills[log.skillId] || 20) + Math.round(hrs * 3));
        await storage.saveAssessment(req.user.id, { ...assessment, skills: nextSkills });
      }
    }

    const progress = await storage.saveProgressState(req.user.id, {
      studyLogs: [log, ...(current.studyLogs || [])]
    });
    return res.status(201).json({ success: true, persisted: true, log, progress });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to add study log." });
  }
};

const updateTargetCareer = async (req, res) => {
  try {
    const { targetCareerId, compareCareerIds } = req.body || {};
    const patch = {};
    if (targetCareerId) patch.targetCareerId = targetCareerId;
    if (Array.isArray(compareCareerIds)) patch.compareCareerIds = compareCareerIds;
    const progress = await storage.saveProgressState(req.user.id, patch);
    return res.status(200).json({ success: true, persisted: true, progress });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, persisted: false, message: error.message || "Failed to update target career." });
  }
};

module.exports = { getProgress, updateMilestones, addStudyLog, updateTargetCareer };
