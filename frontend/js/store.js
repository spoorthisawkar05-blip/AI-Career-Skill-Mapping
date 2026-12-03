/* Central Reactive Store with LocalStorage Persistence */

import { DEMO_PERSONAS } from './data/skills.js';

const STORAGE_KEY = 'pathpilot_farms_state_v2';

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
      institution: '',
      education: '',
      fieldStudy: '',
      yearTerm: '',
      preferredDomain: 'Still Exploring',
      weeklyHours: 6,
      learningStyle: 'Project-first (build & learn)',
      githubUrl: '',
      bio: ''
    },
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
        workStyle: { ...base.workStyle, ...(parsed.workStyle || {}) },
        skills: { ...(parsed.skills || {}) },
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
      profile: { ...persona.profile },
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
}

export const store = new Store();
