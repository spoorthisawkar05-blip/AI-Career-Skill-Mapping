/* Central Reactive Store with LocalStorage Persistence & Role Session Helpers */

import { DEMO_PERSONAS } from './data/skills.js';

const STORAGE_KEY = 'pathpilot_farms_state_v2';
const SESSION_ROLE_KEY = 'pathpilotRole';
const SESSION_TOKEN_KEY = 'pathpilotToken';
const SESSION_USER_KEY = 'pathpilotUser';
export const VALID_ROLES = ['student', 'company', 'admin'];

export function getSessionRole() {
  try {
    const role = sessionStorage.getItem(SESSION_ROLE_KEY);
    return VALID_ROLES.includes(role) ? role : null;
  } catch {
    return null;
  }
}

export function getAuthToken() {
  try {
    return sessionStorage.getItem(SESSION_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getSessionUser() {
  try {
    const raw = sessionStorage.getItem(SESSION_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSessionRole(role) {
  if (!VALID_ROLES.includes(role)) return false;
  try {
    sessionStorage.setItem(SESSION_ROLE_KEY, role);
    return true;
  } catch {
    return false;
  }
}

export function clearSessionRole() {
  try {
    sessionStorage.removeItem(SESSION_ROLE_KEY);
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_USER_KEY);
  } catch {
    // Ignore sessionStorage errors cleanly
  }
}

export function createInitialState() {
  return {
    theme: 'light',
    activeView: 'landing',
    assessmentStep: 0,
    assessmentCompleted: false,
    activePersonaLabel: null,
    profile: {
      fullName: '',
      email: '',
      phone: '',
      institution: '',
      education: '',
      fieldStudy: '',
      yearTerm: '',
      graduationYear: '',
      experienceLevel: '',
      learningGoal: '',
      placementPriorities: [],
      onboardingCompleted: false,
      preferredDomain: 'Still Exploring',
      weeklyHours: 6,
      learningStyle: 'Project-first (build & learn)',
      githubUrl: '',
      linkedinUrl: '',
      bio: '',
      avatarMeta: null
    },
    unsavedDemoMode: false,
    companyAccount: {
      companyName: 'NovaTech Labs (Demo Partner)',
      contactName: 'Kavya Mehta',
      workEmail: 'talent@novatech-demo.com',
      phone: '+91 80000 20202',
      industry: 'Software & Cloud Products',
      websiteUrl: 'https://novatech-demo.example',
      description: 'Demo industry partner offering student internships and project mentorship tracks.',
      logoMeta: null
    },
    adminAccount: {
      displayName: 'Platform Administrator',
      workEmail: 'admin.ops@pathpilot-demo.edu',
      department: 'IGNITRON Ecosystem Operations',
      scopeLabel: 'Platform-Wide Taxonomy & Role Governance (Demo)',
      notes: 'Client-side demo administrator account. Sensitive credentials are never exposed in profile state.'
    },
    resumeState: {
      uploadedPdfMeta: null,
      generated: false,
      headline: '',
      summary: '',
      projectsText: '',
      generatedAt: null
    },
    companyPostings: [
      {
        id: 'post-1',
        title: 'Frontend Engineering Intern (Demo)',
        domain: 'Software & Cloud',
        requiredSkills: ['HTML & CSS', 'JavaScript (ES6+)', 'Git & Version Control'],
        status: 'Approved',
        workMode: 'Hybrid'
      },
      {
        id: 'post-2',
        title: 'Data Analytics Trainee (Demo)',
        domain: 'Data & AI',
        requiredSkills: ['SQL & Databases', 'Data Visualization', 'Excel / Spreadsheets'],
        status: 'Pending Review',
        workMode: 'Remote'
      }
    ],
    adminSkills: [],
    adminCareerOverrides: {},
    interests: [],
    skills: {},
    workStyle: {
      analytical: 3,
      creative: 3,
      collaboration: 3,
      systemsFocus: 3,
      handsOn: 4
    },
    targetCareerId: 'fullstack-dev',
    compareCareerIds: ['fullstack-dev', 'ai-app-engineer', 'data-scientist'],
    completedMilestones: [],
    studyLogs: [],
    applications: [],
    interviewPrep: {
      completedTopics: [],
      confidenceRating: 3,
      mockNotes: '',
      lastPracticedAt: null
    },
    lastUpdated: new Date().toISOString()
  };
}

class Store {
  constructor() {
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      const parsed = JSON.parse(raw);
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        profile: { ...base.profile, ...(parsed.profile || {}) },
        companyAccount: { ...base.companyAccount, ...(parsed.companyAccount || {}) },
        adminAccount: { ...base.adminAccount, ...(parsed.adminAccount || {}) },
        resumeState: { ...base.resumeState, ...(parsed.resumeState || {}) },
        workStyle: { ...base.workStyle, ...(parsed.workStyle || {}) },
        skills: { ...(parsed.skills || {}) },
        adminCareerOverrides: { ...(parsed.adminCareerOverrides || {}) },
        adminSkills: Array.isArray(parsed.adminSkills) ? parsed.adminSkills : [],
        companyPostings: Array.isArray(parsed.companyPostings) ? parsed.companyPostings : base.companyPostings,
        interests: Array.isArray(parsed.interests) ? parsed.interests : [],
        compareCareerIds: Array.isArray(parsed.compareCareerIds) && parsed.compareCareerIds.length
          ? parsed.compareCareerIds
          : base.compareCareerIds,
        completedMilestones: Array.isArray(parsed.completedMilestones) ? parsed.completedMilestones : [],
        studyLogs: Array.isArray(parsed.studyLogs) ? parsed.studyLogs : []
      };
    } catch {
      return createInitialState();
    }
  }

  save() {
    try {
      this.state.lastUpdated = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  getState() {
    return this.state;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.save();
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setState(updater) {
    const patch = typeof updater === 'function' ? updater(this.state) : updater;
    this.state = { ...this.state, ...patch };
    this.notify();
  }

  updateProfile(profilePatch) {
    this.state = {
      ...this.state,
      activePersonaLabel: null,
      profile: { ...this.state.profile, ...profilePatch }
    };
    this.notify();
  }

  updateCompanyAccount(patch) {
    this.state = {
      ...this.state,
      companyAccount: { ...this.state.companyAccount, ...patch }
    };
    this.notify();
  }

  updateAdminAccount(patch) {
    this.state = {
      ...this.state,
      adminAccount: { ...this.state.adminAccount, ...patch }
    };
    this.notify();
  }

  updateResumeState(patch) {
    this.state = {
      ...this.state,
      resumeState: { ...this.state.resumeState, ...patch }
    };
    this.notify();
  }

  addCompanyPosting(posting) {
    const next = {
      id: `post-${Date.now()}`,
      status: 'Pending Review',
      ...posting
    };
    this.state = {
      ...this.state,
      companyPostings: [next, ...this.state.companyPostings]
    };
    this.notify();
  }

  deleteCompanyPosting(id) {
    this.state = {
      ...this.state,
      companyPostings: this.state.companyPostings.filter((p) => p.id !== id)
    };
    this.notify();
  }

  setPostingStatus(id, status) {
    this.state = {
      ...this.state,
      companyPostings: this.state.companyPostings.map((p) => (p.id === id ? { ...p, status } : p))
    };
    this.notify();
  }

  addAdminSkill(skill) {
    const exists = this.state.adminSkills.some((s) => s.id === skill.id);
    if (exists) return false;
    this.state = {
      ...this.state,
      adminSkills: [...this.state.adminSkills, skill]
    };
    this.notify();
    return true;
  }

  removeAdminSkill(skillId) {
    this.state = {
      ...this.state,
      adminSkills: this.state.adminSkills.filter((s) => s.id !== skillId)
    };
    this.notify();
  }

  setCareerOutlookOverride(careerId, outlookLabel) {
    this.state = {
      ...this.state,
      adminCareerOverrides: {
        ...this.state.adminCareerOverrides,
        [careerId]: outlookLabel
      }
    };
    this.notify();
  }

  setSkillLevel(skillId, level) {
    const nextSkills = { ...this.state.skills };
    if (level === null || level === undefined) {
      delete nextSkills[skillId];
    } else {
      nextSkills[skillId] = Math.max(5, Math.min(100, Number(level)));
    }
    this.state = { ...this.state, skills: nextSkills };
    this.notify();
  }

  toggleInterest(interestId, max = 4) {
    const current = new Set(this.state.interests);
    if (current.has(interestId)) {
      current.delete(interestId);
    } else if (current.size < max) {
      current.add(interestId);
    } else {
      return false;
    }
    this.state = { ...this.state, interests: [...current] };
    this.notify();
    return true;
  }

  setTargetCareer(careerId) {
    const compare = this.state.compareCareerIds.includes(careerId)
      ? this.state.compareCareerIds
      : [careerId, ...this.state.compareCareerIds.slice(0, 2)];
    this.state = {
      ...this.state,
      targetCareerId: careerId,
      compareCareerIds: compare
    };
    this.notify();
  }

  toggleCompareCareer(careerId) {
    const set = new Set(this.state.compareCareerIds);
    if (set.has(careerId)) {
      if (set.size <= 2) return false;
      set.delete(careerId);
    } else {
      if (set.size >= 3) {
        const arr = [...set];
        arr.shift();
        arr.push(careerId);
        this.state = { ...this.state, compareCareerIds: arr };
        this.notify();
        return true;
      }
      set.add(careerId);
    }
    this.state = { ...this.state, compareCareerIds: [...set] };
    this.notify();
    return true;
  }

  toggleMilestone(milestoneId, linkedSkillId = null) {
    const set = new Set(this.state.completedMilestones);
    let nextSkills = { ...this.state.skills };
    if (set.has(milestoneId)) {
      set.delete(milestoneId);
    } else {
      set.add(milestoneId);
      if (linkedSkillId) {
        const prev = Number(nextSkills[linkedSkillId] || 25);
        nextSkills[linkedSkillId] = Math.min(95, prev + 8);
      }
    }
    this.state = {
      ...this.state,
      completedMilestones: [...set],
      skills: nextSkills
    };
    this.notify();
  }

  addStudyLog(entry) {
    const log = {
      id: `log-${Date.now()}`,
      date: entry.date || new Date().toISOString().slice(0, 10),
      topic: entry.topic.trim(),
      hours: Number(entry.hours) || 1,
      skillId: entry.skillId || ''
    };
    let nextSkills = { ...this.state.skills };
    if (log.skillId) {
      const prev = Number(nextSkills[log.skillId] || 20);
      nextSkills[log.skillId] = Math.min(98, prev + Math.round(log.hours * 3));
    }
    this.state = {
      ...this.state,
      studyLogs: [log, ...this.state.studyLogs],
      skills: nextSkills
    };
    this.notify();
  }

  loadDemoPersona(personaId) {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId) || DEMO_PERSONAS[0];
    this.state = {
      ...this.state,
      assessmentCompleted: true,
      assessmentStep: 4,
      activePersonaLabel: persona.badge,
      profile: {
        ...this.state.profile,
        ...persona.profile,
        avatarMeta: this.state.profile.avatarMeta || null
      },
      interests: [...persona.interests],
      skills: { ...persona.skills },
      workStyle: { ...persona.workStyle },
      targetCareerId: persona.targetCareerId,
      compareCareerIds: [...persona.compareCareerIds],
      completedMilestones: [...persona.completedMilestones],
      studyLogs: [...persona.studyLogs]
    };
    this.notify();
    return persona;
  }

  resetAll() {
    const theme = this.state.theme;
    this.state = { ...createInitialState(), theme };
    this.notify();
  }

  hydrateFromServer(patch) {
    this.state = {
      ...this.state,
      ...patch,
      unsavedDemoMode: false,
      profile: patch.profile ? { ...this.state.profile, ...patch.profile } : this.state.profile,
      companyAccount: patch.companyAccount
        ? { ...this.state.companyAccount, ...patch.companyAccount }
        : this.state.companyAccount,
      adminAccount: patch.adminAccount
        ? { ...this.state.adminAccount, ...patch.adminAccount }
        : this.state.adminAccount
    };
    this.save();
  }

  // Updates in-memory state ONLY for clearly labeled Unsaved Demo Mode (never writes localStorage)
  setUnsavedDemoPreview(patch) {
    this.state = {
      ...this.state,
      ...patch,
      unsavedDemoMode: true,
      profile: patch.profile ? { ...this.state.profile, ...patch.profile } : this.state.profile
    };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }
}

export const store = new Store();
