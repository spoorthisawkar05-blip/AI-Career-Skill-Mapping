/* Top Navigation Bar, Mobile Drawer & Theme/Demo Controls */

import { DEMO_PERSONAS } from '../data/skills.js';
import { getApiMode } from '../api.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

export const NAV_ITEMS = [
  { id: 'landing', label: 'Home' },
  { id: 'profile', label: 'Profile' },
  { id: 'assessment', label: 'Assessment' },
  { id: 'recommendations', label: 'Careers' },
  { id: 'compare', label: 'Compare' },
  { id: 'skill-gap', label: 'Skill Gap' },
  { id: 'roadmap', label: 'Roadmap' },
  { id: 'progress', label: 'Progress' }
];

export function renderHeader(onNavigate) {
  const header = document.getElementById('siteHeader');
  if (!header) return;

  const state = store.getState();
  const isDark = state.theme === 'dark';
  const studentName = state.profile?.fullName?.trim();

  header.innerHTML = `
    <div class="demo-banner no-print">
      <div class="shell demo-banner-inner">
        <span>
          <strong>PathPilot Demo Mode:</strong>
          ${getApiMode() === 'local-demo'
            ? 'Running transparent local rule-based scoring &amp; browser persistence (ready for Member 2/3 backend &amp; AI integration).'
            : 'Connected to Backend &amp; AI Engine API.'}
        </span>
        <div class="row-wrap">
          <label for="quickPersonaSelect" class="sr-only">Load demo persona</label>
          <select id="quickPersonaSelect" class="select" style="padding:4px 10px;font-size:.78rem;width:auto;border-radius:8px">
            <option value="">Load Demo Persona...</option>
            ${DEMO_PERSONAS.map((p) => `<option value="${esc(p.id)}">${esc(p.profile.fullName)} (${esc(p.profile.preferredDomain)})</option>`).join('')}
          </select>
          <span class="pill pill-brand">${esc(state.activePersonaLabel || (studentName ? `Student: ${studentName}` : 'IGNITRON 2K26 · Team FARMS'))}</span>
        </div>
      </div>
    </div>

    <div class="shell nav-bar">
      <a href="#landing" class="brand" data-nav="landing" aria-label="PathPilot Home">
        <span class="brand-mark">P</span>
        <span>
          PathPilot
          <span class="brand-sub">AI Career &amp; Skill Ecosystem</span>
        </span>
      </a>

      <nav class="nav-links" aria-label="Primary navigation">
        ${NAV_ITEMS.map((item) => `
          <button type="button" class="nav-link ${state.activeView === item.id ? 'active' : ''}"
            data-nav="${item.id}" aria-current="${state.activeView === item.id ? 'page' : 'false'}">
            ${esc(item.label)}
          </button>
        `).join('')}
      </nav>

      <div class="nav-actions">
        <button type="button" class="icon-btn" id="themeToggleBtn" aria-label="Toggle color theme" title="Toggle light/dark theme">
          ${isDark ? '☀️' : '🌙'}
        </button>
        <button type="button" class="btn btn-primary btn-sm" data-nav="assessment">
          ${state.assessmentCompleted ? 'Update Assessment' : 'Start Assessment'}
        </button>
        <button type="button" class="icon-btn mobile-menu-btn" id="mobileMenuBtn" aria-expanded="false" aria-label="Open navigation menu">
          ☰
        </button>
      </div>
    </div>

    <div class="mobile-drawer" id="mobileDrawer" aria-label="Mobile navigation">
      ${NAV_ITEMS.map((item) => `
        <button type="button" class="nav-link ${state.activeView === item.id ? 'active' : ''}" data-nav="${item.id}" style="text-align:left">
          ${esc(item.label)}
        </button>
      `).join('')}
    </div>
  `;

  header.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const view = el.dataset.nav;
      header.querySelector('#mobileDrawer')?.classList.remove('open');
      onNavigate(view);
    });
  });

  header.querySelector('#themeToggleBtn')?.addEventListener('click', () => {
    const next = store.getState().theme === 'dark' ? 'light' : 'dark';
    store.setState({ theme: next });
    document.documentElement.setAttribute('data-theme', next);
    showToast(`Switched to ${next} mode`);
  });

  const menuBtn = header.querySelector('#mobileMenuBtn');
  const drawer = header.querySelector('#mobileDrawer');
  menuBtn?.addEventListener('click', () => {
    const open = drawer.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  header.querySelector('#quickPersonaSelect')?.addEventListener('change', (e) => {
    const id = e.target.value;
    if (!id) return;
    const persona = store.loadDemoPersona(id);
    showToast(`Loaded ${persona.profile.fullName} (${persona.badge})`);
    if (store.getState().activeView === 'landing') {
      onNavigate('recommendations');
    } else {
      onNavigate(store.getState().activeView, true, true);
    }
  });
}
