/* PathPilot Application Entry Point & Hash Router */

import { NAV_ITEMS, renderHeader } from './components/navbar.js';
import { store } from './store.js';
import { renderAssessmentView } from './views/assessment.js';
import { renderCompareView } from './views/compare.js';
import { renderLandingView } from './views/landing.js';
import { renderProfileView } from './views/profile.js';
import { renderProgressView } from './views/progress.js';
import { renderRecommendationsView } from './views/recommendations.js';
import { renderRoadmapView } from './views/roadmap.js';
import { renderSkillGapView } from './views/skillGap.js';

const VALID_VIEWS = new Set(NAV_ITEMS.map((item) => item.id));

const VIEW_RENDERERS = {
  landing: renderLandingView,
  profile: renderProfileView,
  assessment: renderAssessmentView,
  recommendations: renderRecommendationsView,
  compare: renderCompareView,
  'skill-gap': renderSkillGapView,
  roadmap: renderRoadmapView,
  progress: renderProgressView
};

let currentRenderedView = null;

async function renderCurrentView() {
  const state = store.getState();
  document.documentElement.setAttribute('data-theme', state.theme || 'light');

  renderHeader(navigate);

  const main = document.getElementById('appMain');
  if (!main) return;

  const viewId = VALID_VIEWS.has(state.activeView) ? state.activeView : 'landing';
  const viewChanged = currentRenderedView !== viewId;
  currentRenderedView = viewId;
  const renderer = VIEW_RENDERERS[viewId] || renderLandingView;
  await renderer(main, navigate);
  if (viewChanged) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

export function navigate(viewId, updateHash = true, forceRender = false) {
  const nextView = VALID_VIEWS.has(viewId) ? viewId : 'landing';
  const changed = nextView !== store.getState().activeView;

  if (updateHash && window.location.hash !== `#${nextView}`) {
    window.location.hash = `#${nextView}`;
  }

  if (changed) {
    store.setState({ activeView: nextView });
    window.scrollTo({ top: 0, behavior: 'instant' });
  } else if (forceRender) {
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function init() {
  const hashView = window.location.hash.replace(/^#/, '');
  if (VALID_VIEWS.has(hashView)) {
    store.setState({ activeView: hashView });
  }

  store.subscribe((state) => {
    document.documentElement.setAttribute('data-theme', state.theme || 'light');
    renderHeader(navigate);
    if (state.activeView !== currentRenderedView) {
      renderCurrentView();
    }
  });

  window.addEventListener('hashchange', () => {
    const next = window.location.hash.replace(/^#/, '');
    if (VALID_VIEWS.has(next) && next !== store.getState().activeView) {
      navigate(next, false);
    }
  });

  renderCurrentView();
}

init();
