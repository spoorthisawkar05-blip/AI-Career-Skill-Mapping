/* Local Demo Scoring Engine (Transparent rule-based logic until Member 3's AI engine is connected) */

import { CAREER_CATALOG } from './data/careers.js';
import { INTEREST_CATALOG, SKILL_CATALOG } from './data/skills.js';
import { store } from './store.js';

const SKILL_MAP = new Map(SKILL_CATALOG.map((s) => [s.id, s]));
const INTEREST_MAP = new Map(INTEREST_CATALOG.map((i) => [i.id, i]));

export function getSkillName(skillId) {
  const base = SKILL_MAP.get(skillId)?.name;
  if (base) return base;
  const adminMatch = (store.getState().adminSkills || []).find((s) => s.id === skillId);
  return adminMatch?.name || skillId;
}

export function getInterestLabel(interestId) {
  return INTEREST_MAP.get(interestId)?.label || interestId;
}

export function hasAssessmentInput(state) {
  const hasSkills = Object.keys(state.skills || {}).length > 0;
  const hasInterests = (state.interests || []).length > 0;
  const hasEducation = Boolean(state.profile?.education && state.profile?.fieldStudy);
  return hasSkills || hasInterests || hasEducation;
}

function scoreCareer(career, state) {
  const studentSkills = state.skills || {};
  const studentInterests = new Set(state.interests || []);
  const workStyle = state.workStyle || {};
  const weeklyHours = Math.max(1, Number(state.profile?.weeklyHours) || 6);

  // 1. Weighted Skill Readiness (50% weight)
  let totalWeight = 0;
  let earnedWeight = 0;
  let masteredCount = 0;
  let strengthenCount = 0;
  let missingCount = 0;
  let estimatedMissingHours = 0;

  for (const req of career.requiredSkills) {
    const current = Number(studentSkills[req.skillId] || 0);
    const ratio = Math.min(1, current / req.targetLevel);
    totalWeight += req.weight;
    earnedWeight += ratio * req.weight;

    if (current >= req.targetLevel) {
      masteredCount += 1;
    } else if (current >= 35) {
      strengthenCount += 1;
      estimatedMissingHours += Math.ceil(((req.targetLevel - current) / 100) * 18 * (req.weight * 0.6));
    } else {
      missingCount += 1;
      estimatedMissingHours += Math.ceil(((req.targetLevel - current) / 100) * 24 * (req.weight * 0.7));
    }
  }
  const skillScore = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;

  // 2. Interest Alignment (28% weight)
  const matchingInterests = career.interests.filter((id) => studentInterests.has(id));
  let interestScore = 30;
  if (studentInterests.size > 0) {
    const coverage = matchingInterests.length / Math.min(career.interests.length, studentInterests.size);
    interestScore = Math.round(Math.min(100, 22 + coverage * 78));
  }

  // 3. Work-Style Fit (18% weight)
  const dimensions = Object.keys(career.workStyleTarget);
  let styleDistance = 0;
  for (const dim of dimensions) {
    const userVal = Number(workStyle[dim] || 3);
    const targetVal = career.workStyleTarget[dim];
    styleDistance += Math.abs(userVal - targetVal);
  }
  const maxDistance = dimensions.length * 4;
  const workStyleScore = Math.round(Math.max(25, (1 - styleDistance / maxDistance) * 100));

  // 4. Field & Domain Preference Bonus (4% weight)
  let contextBonus = 50;
  if (career.recommendedFields.includes(state.profile?.fieldStudy)) {
    contextBonus += 35;
  }
  if (state.profile?.preferredDomain && state.profile.preferredDomain === career.domain) {
    contextBonus += 15;
  }
  contextBonus = Math.min(100, contextBonus);

  const matchScore = Math.round(
    skillScore * 0.5 +
    interestScore * 0.28 +
    workStyleScore * 0.18 +
    contextBonus * 0.04
  );

  const readinessTier =
    matchScore >= 74 ? 'Ready Soon' : matchScore >= 52 ? 'Moderate Ramp' : 'Stretch Goal';

  const estimatedWeeks = Math.max(2, Math.ceil(estimatedMissingHours / weeklyHours));

  const explainability = [];
  if (matchingInterests.length > 0) {
    explainability.push(`Matches interests: ${matchingInterests.map(getInterestLabel).join(', ')}`);
  } else {
    explainability.push('Explores new interest areas outside your current picks');
  }
  if (masteredCount > 0) {
    explainability.push(`${masteredCount}/${career.requiredSkills.length} role skills already at target`);
  } else {
    explainability.push('Foundational ramp-up path from starter skills');
  }
  if (workStyleScore >= 75) {
    explainability.push('Strong cognitive & work-style alignment');
  }

  return {
    career,
    matchScore,
    breakdown: {
      skillScore,
      interestScore,
      workStyleScore,
      contextBonus
    },
    readinessTier,
    estimatedMissingHours,
    estimatedWeeks,
    gapSummary: {
      masteredCount,
      strengthenCount,
      missingCount
    },
    explainability
  };
}

export function computeCareerRecommendations(state) {
  const overrides = state.adminCareerOverrides || {};
  const results = CAREER_CATALOG.map((career) => {
    const effectiveCareer = overrides[career.id]
      ? { ...career, illustrativeOutlook: overrides[career.id] }
      : career;
    return scoreCareer(effectiveCareer, state);
  });
  results.sort((a, b) => b.matchScore - a.matchScore);
  return results;
}

export function analyzeSkillGaps(state, careerId) {
  const career = CAREER_CATALOG.find((c) => c.id === careerId) || CAREER_CATALOG[0];
  const studentSkills = state.skills || {};

  const mastered = [];
  const strengthen = [];
  const missing = [];

  for (const req of career.requiredSkills) {
    const current = Number(studentSkills[req.skillId] || 0);
    const gap = Math.max(0, req.targetLevel - current);
    const item = {
      ...req,
      current,
      gap,
      impactPoints: Math.round((gap / req.targetLevel) * req.weight * 4)
    };

    if (current >= req.targetLevel) {
      mastered.push(item);
    } else if (current >= 35) {
      strengthen.push(item);
    } else {
      missing.push(item);
    }
  }

  missing.sort((a, b) => b.weight - a.weight || b.gap - a.gap);
  strengthen.sort((a, b) => b.weight - a.weight || b.gap - a.gap);

  const radarAxes = career.requiredSkills.slice(0, 6).map((req) => ({
    label: req.name.replace(/\s*\(.*?\)/g, ''),
    current: Number(studentSkills[req.skillId] || 0),
    target: req.targetLevel
  }));

  const currentScored = scoreCareer(career, state);
  const topGaps = [...missing, ...strengthen].slice(0, 3);
  const simulatedSkills = { ...studentSkills };
  for (const g of topGaps) {
    simulatedSkills[g.skillId] = g.targetLevel;
  }
  const projectedScored = scoreCareer(career, { ...state, skills: simulatedSkills });

  return {
    career,
    currentMatch: currentScored.matchScore,
    projectedMatch: projectedScored.matchScore,
    topPriorityGaps: topGaps,
    mastered,
    strengthen,
    missing,
    radarAxes
  };
}

export function generatePersonalizedRoadmap(state, careerId) {
  const career = CAREER_CATALOG.find((c) => c.id === careerId) || CAREER_CATALOG[0];
  const studentSkills = state.skills || {};
  const completedSet = new Set(state.completedMilestones || []);
  const weeklyHours = Math.max(1, Number(state.profile?.weeklyHours) || 6);

  let runningHours = 0;
  const phasesMap = new Map();

  for (const tpl of career.roadmapTemplates) {
    const req = career.requiredSkills.find((r) => r.skillId === tpl.skillId);
    const current = Number(studentSkills[tpl.skillId] || 0);
    const target = req?.targetLevel || 75;
    const isSkillReady = current >= target;
    const isCompleted = completedSet.has(tpl.id);

    const adjustedHours = isSkillReady ? Math.max(2, Math.round(tpl.hours * 0.35)) : tpl.hours;
    const startWeek = Math.floor(runningHours / weeklyHours) + 1;
    runningHours += adjustedHours;
    const endWeek = Math.max(startWeek, Math.ceil(runningHours / weeklyHours));

    const item = {
      ...tpl,
      currentSkillLevel: current,
      targetSkillLevel: target,
      isSkillReady,
      isCompleted,
      adjustedHours,
      weekWindow: startWeek === endWeek ? `Week ${startWeek}` : `Weeks ${startWeek}–${endWeek}`,
      statusLabel: isCompleted
        ? 'Completed'
        : isSkillReady
          ? 'Review / Fast-Track'
          : current >= 35
            ? 'Strengthen Gap'
            : 'Priority Build'
    };

    if (!phasesMap.has(tpl.phase)) {
      phasesMap.set(tpl.phase, []);
    }
    phasesMap.get(tpl.phase).push(item);
  }

  const phases = [...phasesMap.entries()].map(([phaseName, items]) => ({
    phaseName,
    items
  }));

  const allItems = phases.flatMap((p) => p.items);
  const completedCount = allItems.filter((i) => i.isCompleted).length;

  return {
    career,
    phases,
    totalMilestones: allItems.length,
    completedCount,
    completionPct: allItems.length ? Math.round((completedCount / allItems.length) * 100) : 0,
    totalEstimatedHours: runningHours,
    totalWeeks: Math.max(1, Math.ceil(runningHours / weeklyHours))
  };
}
