/* Clean Backend & AI Engine Integration Adapter
 * Currently runs in Local Demo Mode (`baseUrl = null`).
 * When Member 2 (Backend) and Member 3 (AI Engine) expose REST endpoints,
 * set `configureApi({ baseUrl: 'http://localhost:8000/api' })` or window.PATHPILOT_API_URL.
 */

import {
  analyzeSkillGaps,
  computeCareerRecommendations,
  generatePersonalizedRoadmap
} from './engine.js';

const config = {
  baseUrl: typeof window !== 'undefined' && window.PATHPILOT_API_URL ? window.PATHPILOT_API_URL : null,
  timeoutMs: 4500
};

export function configureApi({ baseUrl, timeoutMs } = {}) {
  if (baseUrl !== undefined) config.baseUrl = baseUrl;
  if (timeoutMs !== undefined) config.timeoutMs = timeoutMs;
}

export function getApiMode() {
  return config.baseUrl ? 'remote-api' : 'local-demo';
}

async function requestJson(path, options = {}) {
  if (!config.baseUrl) {
    throw new Error('LOCAL_DEMO_MODE');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const res = await fetch(`${config.baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      signal: controller.signal,
      ...options
    });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const PathPilotAPI = {
  async saveStudentProfile(profilePayload) {
    try {
      const data = await requestJson('/students/profile', {
        method: 'POST',
        body: JSON.stringify(profilePayload)
      });
      return { mode: 'remote-api', data };
    } catch {
      return { mode: 'local-demo', data: profilePayload };
    }
  },

  async fetchRecommendations(state) {
    try {
      const data = await requestJson('/ai/recommendations', {
        method: 'POST',
        body: JSON.stringify({
          profile: state.profile,
          interests: state.interests,
          skills: state.skills,
          workStyle: state.workStyle
        })
      });
      return { mode: 'remote-api', recommendations: data.recommendations };
    } catch {
      return {
        mode: 'local-demo',
        recommendations: computeCareerRecommendations(state)
      };
    }
  },

  async fetchSkillGap(state, careerId) {
    try {
      const data = await requestJson('/ai/skill-gap', {
        method: 'POST',
        body: JSON.stringify({ skills: state.skills, careerId })
      });
      return { mode: 'remote-api', analysis: data };
    } catch {
      return {
        mode: 'local-demo',
        analysis: analyzeSkillGaps(state, careerId)
      };
    }
  },

  async fetchRoadmap(state, careerId) {
    try {
      const data = await requestJson('/ai/roadmap', {
        method: 'POST',
        body: JSON.stringify({
          careerId,
          skills: state.skills,
          weeklyHours: state.profile.weeklyHours,
          completedMilestones: state.completedMilestones
        })
      });
      return { mode: 'remote-api', roadmap: data };
    } catch {
      return {
        mode: 'local-demo',
        roadmap: generatePersonalizedRoadmap(state, careerId)
      };
    }
  }
};
