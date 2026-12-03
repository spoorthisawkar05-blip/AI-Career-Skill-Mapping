/* PathPilot Application Entry Point, Role-Based Route Guards & Hash Router */

import { PathPilotAPI } from './api.js';
import { renderHeader, requestLogout } from './components/navbar.js';
import { clearSessionRole, getAuthToken, getSessionRole, store } from './store.js';
import { showToast } from './utils.js';
import { renderAccountView } from './views/account.js';
import { renderAdminDashboardView } from './views/adminDashboard.js';
import { renderAssessmentView } from './views/assessment.js';
import { renderCompanyDashboardView } from './views/companyDashboard.js';
import { renderCompareView } from './views/compare.js';
import { renderInterviewPrepView } from './views/interviewPrep.js';
import { renderLandingView } from './views/landing.js';
import { renderOnboardingView } from './views/onboarding.js';
import { renderProfileView } from './views/profile.js';
import { renderProgressView } from './views/progress.js';
import { renderRecommendationsView } from './views/recommendations.js';
import { renderResumeView } from './views/resume.js';
import { renderRoadmapView } from './views/roadmap.js';
import { renderSkillGapView } from './views/skillGap.js';
import { renderStudentDashboardView } from './views/studentDashboard.js';

const ROLE_ALLOWED_VIEWS = {
  student: new Set([
    'landing',
    'dashboard',
    'onboarding',
    'account',
    'resume',
    'profile',
    'assessment',
    'recommendations',
    'compare',
    'skill-gap',
    'roadmap',
    'interview-prep',
    'progress'
  ]),
  company: new Set([
    'landing',
    'company-dashboard',
    'account'
  ]),
  admin: new Set([
    'landing',
    'admin-dashboard',
    'account',
    'recommendations'
  ])
};

const DEFAULT_VIEW_BY_ROLE = {
  student: 'dashboard',
  company: 'company-dashboard',
  admin: 'admin-dashboard'
};

const VIEW_RENDERERS = {
  landing: renderLandingView,
  dashboard: renderStudentDashboardView,
  onboarding: renderOnboardingView,
  account: (main, nav) => renderAccountView(main, nav, requestLogout),
  resume: renderResumeView,
  profile: renderProfileView,
  assessment: renderAssessmentView,
  recommendations: renderRecommendationsView,
  compare: renderCompareView,
  'skill-gap': renderSkillGapView,
  roadmap: renderRoadmapView,
  'interview-prep': renderInterviewPrepView,
  progress: renderProgressView,
  'company-dashboard': renderCompanyDashboardView,
  'admin-dashboard': renderAdminDashboardView
};

const ALL_KNOWN_VIEWS = new Set(Object.keys(VIEW_RENDERERS));

let currentRenderedView = null;

function redirectToLogin() {
  const main = document.getElementById('appMain');
  if (main) main.innerHTML = '';
  window.location.replace('./login.html');
}

function resolveAuthorizedView(requestedView) {
  const role = getSessionRole();
  const cleanView = ALL_KNOWN_VIEWS.has(requestedView) ? requestedView : 'landing';

  if (!role) {
    if (cleanView === 'landing') return { ok: true, view: 'landing', role: null };
    return { ok: false, redirectLogin: true };
  }

  const allowed = ROLE_ALLOWED_VIEWS[role] || new Set(['landing']);
  if (!allowed.has(cleanView)) {
    return {
      ok: false,
      fallbackView: DEFAULT_VIEW_BY_ROLE[role] || 'landing',
      denied: true
    };
  }

  return { ok: true, view: cleanView, role };
}

async function renderCurrentView() {
  const state = store.getState();
  document.documentElement.setAttribute('data-theme', state.theme || 'light');

  const check = resolveAuthorizedView(state.activeView);
  if (check.redirectLogin) {
    redirectToLogin();
    return;
  }
  if (check.denied) {
    showToast('Access restricted for your current role.');
    navigate(check.fallbackView, true, true);
    return;
  }

  renderHeader(navigate);

  const main = document.getElementById('appMain');
  if (!main) return;

  const viewId = check.view;
  const viewChanged = currentRenderedView !== viewId;
  currentRenderedView = viewId;
  const renderer = VIEW_RENDERERS[viewId] || renderLandingView;
  await renderer(main, navigate);
  if (viewChanged) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function navigate(viewId, updateHash = true, forceRender = false) {
  const check = resolveAuthorizedView(viewId);
  if (check.redirectLogin) {
    redirectToLogin();
    return;
  }

  const targetView = check.denied ? check.fallbackView : check.view;
  if (check.denied) {
    showToast('Access restricted for your current role.');
  }

  const changed = targetView !== store.getState().activeView;

  if (updateHash && window.location.hash !== `#${targetView}`) {
    window.location.hash = `#${targetView}`;
  }

  if (changed) {
    store.setState({ activeView: targetView });
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (forceRender) {
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function stripLegacyQueryParams() {
  if (window.location.search) {
    const cleanUrl = `${window.location.pathname}${window.location.hash || ''}`;
    window.history.replaceState({}, '', cleanUrl);
  }
}

async function hydrateAuthenticatedSession(role, targetView) {
  const token = getAuthToken();
  if (!role || !token) return;

  const sessionCheck = await PathPilotAPI.verifySession();
  if (!sessionCheck.ok && sessionCheck.status === 401) {
    clearSessionRole();
    redirectToLogin();
    return false;
  }

  const currentUid = sessionCheck.user?.id || null;
  if (currentUid && store.getState().lastUserId && store.getState().lastUserId !== currentUid) {
    store.resetAll();
  }
  const patch = {
    ...(currentUid ? { lastUserId: currentUid } : {}),
    ...(targetView ? { activeView: targetView } : {})
  };

  const [accRes, taxRes] = await Promise.all([
    PathPilotAPI.getMyAccount(),
    PathPilotAPI.getPlatformTaxonomy()
  ]);
  if (taxRes?.success) {
    patch.adminSkills = taxRes.adminSkills || [];
    patch.adminCareerOverrides = taxRes.careerOverrides || {};
  }

  if (accRes?.success && accRes.account) {
    if (role === 'student') patch.profile = accRes.account;
    if (role === 'company') patch.companyAccount = accRes.account;
    if (role === 'admin') patch.adminAccount = accRes.account;
  }

  if (role === 'student') {
    const [assessRes, progRes, appsRes, prepRes] = await Promise.all([
      PathPilotAPI.getMyAssessment(),
      PathPilotAPI.getProgress(),
      PathPilotAPI.getApplications(),
      PathPilotAPI.getInterviewPrep()
    ]);
    if (assessRes?.success && assessRes.assessment) {
      const a = assessRes.assessment;
      patch.interests = a.interests || [];
      patch.skills = a.skills || {};
      patch.workStyle = a.workStyle || store.getState().workStyle;
      patch.assessmentCompleted = Boolean(a.completed);
    }
    if (progRes?.success && progRes.progress) {
      patch.targetCareerId = progRes.progress.targetCareerId || store.getState().targetCareerId;
      patch.compareCareerIds = progRes.progress.compareCareerIds || store.getState().compareCareerIds;
      patch.completedMilestones = progRes.progress.completedMilestones || [];
      patch.studyLogs = progRes.progress.studyLogs || [];
    }
    if (appsRes?.success && appsRes.dbConnected) {
      patch.applications = appsRes.applications || [];
    }
    if (prepRes?.success && prepRes.dbConnected && prepRes.prep) {
      patch.interviewPrep = prepRes.prep;
    }
  } else if (role === 'company') {
    const postRes = await PathPilotAPI.getCompanyPostings();
    if (postRes?.success) patch.companyPostings = postRes.postings || [];
  } else if (role === 'admin') {
    const adminRes = await PathPilotAPI.getAdminOverview();
    if (adminRes?.success) {
      patch.companyPostings = adminRes.postings || [];
      patch.adminSkills = adminRes.adminSkills || [];
      patch.adminCareerOverrides = adminRes.careerOverrides || {};
    }
  }

  store.hydrateFromServer(patch);
  return true;
}

async function init() {
  stripLegacyQueryParams();

  const rawHash = window.location.hash.replace(/^#/, '');
  const initialRequested = rawHash || 'landing';
  const check = resolveAuthorizedView(initialRequested);

  if (check.redirectLogin) {
    redirectToLogin();
    return;
  }

  const initialView = check.denied ? check.fallbackView : check.view;
  if (check.denied) {
    window.location.hash = `#${initialView}`;
  }

  store.state = { ...store.state, activeView: initialView };

  const hydrated = await hydrateAuthenticatedSession(check.role, initialView);
  if (hydrated === false) return;

  store.subscribe((state) => {
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
    renderHeader(navigate);
    if (state.activeView !== currentRenderedView) {
      renderCurrentView();
    }
  });

  window.addEventListener('hashchange', () => {
    const next = window.location.hash.replace(/^#/, '') || 'landing';
    const hashCheck = resolveAuthorizedView(next);
    if (hashCheck.redirectLogin) {
      redirectToLogin();
      return;
    }
    const safeNext = hashCheck.denied ? hashCheck.fallbackView : hashCheck.view;
    if (hashCheck.denied) {
      showToast('Access restricted for your current role.');
      window.location.hash = `#${safeNext}`;
    }
    if (safeNext !== store.getState().activeView) {
      navigate(safeNext, false);
    }
  });

  // Guard against browser Back restoring a cached protected dashboard after logout
  window.addEventListener('pageshow', () => {
    const role = getSessionRole();
    const activeHash = window.location.hash.replace(/^#/, '') || 'landing';
    if (!role && activeHash !== 'landing') {
      redirectToLogin();
      return;
    }
    if (role !== getSessionRole() || !role) {
      renderCurrentView();
    }
  });

  renderCurrentView();
}

init();
