/* Full-Stack Backend & AI Engine Integration Adapter
 * Connects to Node.js/Express Backend (default http://127.0.0.1:5000/api),
 * which persists to MySQL (or explicit backend dev store) and invokes the Python Flask AI Engine.
 * Falls back cleanly to Local Demo logic ONLY when backend is unreachable.
 */

import {
  analyzeSkillGaps,
  computeCareerRecommendations,
  generatePersonalizedRoadmap
} from './engine.js';
import { getAuthToken } from './store.js';

const defaultBaseUrl =
  typeof window !== 'undefined' && ['127.0.0.1', 'localhost'].includes(window.location.hostname)
    ? 'http://127.0.0.1:5000/api'
    : null;

const config = {
  baseUrl: typeof window !== 'undefined' && window.PATHPILOT_API_URL ? window.PATHPILOT_API_URL : defaultBaseUrl,
  timeoutMs: 5000
};

let lastObservedMode = config.baseUrl ? 'backend-api' : 'local-demo';

export function configureApi({ baseUrl, timeoutMs } = {}) {
  if (baseUrl !== undefined) config.baseUrl = baseUrl;
  if (timeoutMs !== undefined) config.timeoutMs = timeoutMs;
}

export function getApiMode() {
  return lastObservedMode;
}

async function requestJson(path, options = {}) {
  if (!config.baseUrl) {
    throw new Error('NO_BACKEND_CONFIGURED');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  const token = getAuthToken();

  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };
    const res = await fetch(`${config.baseUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || `HTTP_${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    lastObservedMode = 'backend-api';
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const PathPilotAPI = {
  async verifySession() {
    try {
      const data = await requestJson('/auth/me');
      return { ok: true, user: data.user };
    } catch (err) {
      return { ok: false, status: err.status, message: err.message };
    }
  },

  async getServiceHealth() {
    try {
      return await requestJson('/health/services');
    } catch {
      return null;
    }
  },

  async getMyAccount() {
    try {
      return await requestJson('/account/me');
    } catch {
      return null;
    }
  },

  async saveMyAccount(payload) {
    try {
      const data = await requestJson('/account/me', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      return { mode: 'backend-api', persisted: true, dbConnected: true, data: data.account };
    } catch (err) {
      if (err.status && err.status >= 400 && err.status < 500) throw err;
      if (err.status === 503) {
        return { mode: 'backend-api', persisted: false, dbConnected: false, message: err.message, data: payload };
      }
      lastObservedMode = 'local-demo';
      return { mode: 'local-demo', persisted: false, dbConnected: false, data: payload };
    }
  },

  async saveStudentProfile(profilePayload) {
    return this.saveMyAccount(profilePayload);
  },

  async getMyAssessment() {
    try {
      return await requestJson('/assessments/me');
    } catch {
      return null;
    }
  },

  async saveAssessment(payload) {
    try {
      return await requestJson('/assessments', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
    } catch (err) {
      return {
        success: false,
        persisted: false,
        dbConnected: false,
        status: err.status || 0,
        message: err.message || 'Unable to save assessment.'
      };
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
      return {
        mode: data.engineSource || 'python-ai-engine',
        scoreNote: data.scoreNote,
        recommendations: data.recommendations
      };
    } catch (err) {
      if (err.status === 400) {
        return {
          mode: 'python-ai-engine',
          message: err.message,
          recommendations: computeCareerRecommendations(state)
        };
      }
      lastObservedMode = 'local-demo';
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
      return { mode: data.engineSource || 'python-ai-engine', analysis: data.analysis };
    } catch {
      lastObservedMode = 'local-demo';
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
      return { mode: data.engineSource || 'python-ai-engine', roadmap: data.roadmap };
    } catch {
      lastObservedMode = 'local-demo';
      return {
        mode: 'local-demo',
        roadmap: generatePersonalizedRoadmap(state, careerId)
      };
    }
  },

  async getProgress() {
    try {
      return await requestJson('/progress');
    } catch {
      return null;
    }
  },

  async updateMilestones(payload) {
    try {
      return await requestJson('/progress/milestones', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } catch {
      return null;
    }
  },

  async addStudyLog(entry) {
    try {
      return await requestJson('/progress/study-logs', {
        method: 'POST',
        body: JSON.stringify(entry)
      });
    } catch {
      return null;
    }
  },

  async updateTargetCareer(payload) {
    try {
      return await requestJson('/progress/target-career', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
    } catch (err) {
      return {
        success: false,
        persisted: false,
        dbConnected: false,
        status: err.status || 0,
        message: err.message || 'Unable to persist target career.'
      };
    }
  },

  async getCompanyPostings() {
    try {
      return await requestJson('/company/postings');
    } catch {
      return null;
    }
  },

  async addCompanyPosting(post) {
    try {
      return await requestJson('/company/postings', {
        method: 'POST',
        body: JSON.stringify(post)
      });
    } catch {
      return null;
    }
  },

  async deleteCompanyPosting(id) {
    try {
      return await requestJson(`/company/postings/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      return null;
    }
  },

  async getAdminOverview() {
    try {
      return await requestJson('/admin/overview');
    } catch {
      return null;
    }
  },

  async setPostingStatus(id, status) {
    try {
      return await requestJson(`/admin/postings/${encodeURIComponent(id)}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
    } catch {
      return null;
    }
  },

  async addAdminSkill(skill) {
    try {
      return await requestJson('/admin/skills', {
        method: 'POST',
        body: JSON.stringify(skill)
      });
    } catch {
      return null;
    }
  },

  async removeAdminSkill(id) {
    try {
      return await requestJson(`/admin/skills/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      return null;
    }
  },

  async setCareerOutlookOverride(careerId, outlookLabel) {
    try {
      return await requestJson(`/admin/career-overrides/${encodeURIComponent(careerId)}`, {
        method: 'PUT',
        body: JSON.stringify({ outlookLabel })
      });
    } catch {
      return null;
    }
  },

  async getPlatformTaxonomy() {
    try {
      return await requestJson('/skills/catalog');
    } catch {
      return null;
    }
  },

  async getStudentDashboard() {
    try {
      return await requestJson('/student-dashboard');
    } catch {
      return null;
    }
  },

  async getApplications() {
    try {
      return await requestJson('/applications');
    } catch {
      return null;
    }
  },

  async createApplication(payload) {
    return requestJson('/applications', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateApplication(id, patch) {
    return requestJson(`/applications/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch)
    });
  },

  async deleteApplication(id) {
    return requestJson(`/applications/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async getInterviewPrep() {
    try {
      return await requestJson('/interview-prep');
    } catch {
      return null;
    }
  },

  async saveInterviewPrep(payload) {
    return requestJson('/interview-prep', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  }
};
