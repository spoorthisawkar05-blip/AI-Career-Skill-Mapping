/* Role-Aware Top Navigation Bar, Mobile Drawer, Theme & Logout Controls */

import { getApiMode } from '../api.js';
import { DEMO_PERSONAS } from '../data/skills.js';
import { clearSessionRole, getSessionRole, store } from '../store.js';
import { esc, showToast } from '../utils.js';
import { openModal } from './modal.js';

export const ROLE_NAV_ITEMS = {
  guest: [
    { id: 'landing', label: 'Home' }
  ],
  student: [
    { id: 'landing', label: 'Home' },
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'onboarding', label: 'Onboarding' },
    { id: 'assessment', label: 'Assessment' },
    { id: 'recommendations', label: 'Careers' },
    { id: 'skill-gap', label: 'Skill Gap' },
    { id: 'roadmap', label: 'Roadmap' },
    { id: 'interview-prep', label: 'Prep' },
    { id: 'resume', label: 'Resume' },
    { id: 'account', label: 'Account' },
    { id: 'progress', label: 'Progress' }
  ],
  company: [
    { id: 'landing', label: 'Home' },
    { id: 'company-dashboard', label: 'Company Dashboard' },
    { id: 'account', label: 'My Account' }
  ],
  admin: [
    { id: 'landing', label: 'Home' },
    { id: 'admin-dashboard', label: 'Admin Dashboard' },
    { id: 'account', label: 'My Account' },
    { id: 'recommendations', label: 'Career Catalog' }
  ]
};

export function requestLogout() {
  openModal({
    title: 'Confirm Logout',
    bodyHtml: `
      <div class="stack-md">
        <p class="muted" style="margin:0">
          Are you sure you want to log out of your active PathPilot demo session?
          Your saved account profile, skills, and resume data will stay preserved in this browser.
        </p>
        <div class="row-between" style="padding-top:10px;border-top:1px solid var(--line)">
          <button type="button" class="btn btn-light btn-sm" id="cancelLogoutBtn">Cancel</button>
          <button type="button" class="btn btn-primary btn-sm" id="confirmLogoutBtn" style="background:var(--rose-ink)">
            Yes, Log Out
          </button>
        </div>
      </div>
    `,
    onMount: (bodyEl, close) => {
      bodyEl.querySelector('#cancelLogoutBtn')?.addEventListener('click', close);
      bodyEl.querySelector('#confirmLogoutBtn')?.addEventListener('click', () => {
        clearSessionRole();
        close();
        window.location.replace('./login.html');
      });
    }
  });
}

function getUserBadgeLabel(role, state) {
  if (role === 'student') {
    const name = state.profile?.fullName?.trim();
    return state.activePersonaLabel || (name ? `Student: ${name}` : 'Role: Student');
  }
  if (role === 'company') {
    return `Company: ${state.companyAccount?.companyName || 'Partner'}`;
  }
  if (role === 'admin') {
    return `Admin: ${state.adminAccount?.displayName || 'Administrator'}`;
  }
  return 'IGNITRON 2K26 · Team FARMS';
}

export function renderHeader(onNavigate) {
  const header = document.getElementById('siteHeader');
  if (!header) return;

  const state = store.getState();
  const role = getSessionRole();
  const isDark = state.theme === 'dark';
  const navItems = role ? (ROLE_NAV_ITEMS[role] || ROLE_NAV_ITEMS.guest) : ROLE_NAV_ITEMS.guest;

  header.innerHTML = `
    <div class="demo-banner no-print">
      <div class="shell demo-banner-inner">
        <span>
          <strong>PathPilot Mode:</strong>
          ${getApiMode() === 'local-demo'
            ? 'Local Demo Fallback (start Backend on port 5000 &amp; Python AI Engine on 5001 for live persistence).'
            : 'Connected to Node.js Backend (5000) &amp; Python Flask AI Engine (5001).'}
        </span>
        <div class="row-wrap">
          ${role === 'student' ? `
            <label for="quickPersonaSelect" class="sr-only">Load demo persona</label>
            <select id="quickPersonaSelect" class="select" style="padding:4px 10px;font-size:.78rem;width:auto;max-width:100%;border-radius:8px">
              <option value="">Load Demo Persona...</option>
              ${DEMO_PERSONAS.map((p) => `<option value="${esc(p.id)}">${esc(p.profile.fullName)} (${esc(p.profile.preferredDomain)})</option>`).join('')}
            </select>
          ` : ''}
          <span class="pill pill-brand">${esc(getUserBadgeLabel(role, state))}</span>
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
        ${navItems.map((item) => `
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
        ${role ? `
          <button type="button" class="btn btn-light btn-sm nav-logout-desktop" id="logoutBtn" style="color:var(--rose-ink)">
            Logout
          </button>
        ` : `
          <a href="./login.html" class="btn btn-primary btn-sm">Login →</a>
        `}
        <button type="button" class="icon-btn mobile-menu-btn" id="mobileMenuBtn" aria-expanded="false" aria-label="Open navigation menu">
          ☰
        </button>
      </div>
    </div>

    <div class="mobile-drawer" id="mobileDrawer" aria-label="Mobile navigation">
      ${navItems.map((item) => `
        <button type="button" class="nav-link ${state.activeView === item.id ? 'active' : ''}" data-nav="${item.id}" style="text-align:left">
          ${esc(item.label)}
        </button>
      `).join('')}
      ${role ? `
        <button type="button" class="btn btn-light btn-sm" id="mobileLogoutBtn" style="color:var(--rose-ink);margin-top:6px">
          Logout (${esc(role)})
        </button>
      ` : `
        <a href="./login.html" class="btn btn-primary btn-sm" style="margin-top:6px">Login →</a>
      `}
    </div>
  `;

  const footerMode = document.getElementById('footerModeText');
  if (footerMode) {
    footerMode.textContent =
      getApiMode() === 'local-demo'
        ? 'Team FARMS · IGNITRON 2K26 · Frontend Module (Local Demo Fallback Mode)'
        : 'Team FARMS · IGNITRON 2K26 · Full-Stack Mode (Node.js Backend + Python AI Engine)';
  }

  const menuBtn = header.querySelector('#mobileMenuBtn');
  const drawer = header.querySelector('#mobileDrawer');

  const closeDrawer = () => {
    drawer?.classList.remove('open');
    menuBtn?.setAttribute('aria-expanded', 'false');
  };

  header.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const view = el.dataset.nav;
      closeDrawer();
      onNavigate(view);
    });
  });

  header.querySelector('#themeToggleBtn')?.addEventListener('click', () => {
    const next = store.getState().theme === 'dark' ? 'light' : 'dark';
    store.setState({ theme: next });
    document.documentElement.setAttribute('data-theme', next);
    showToast(`Switched to ${next} mode`);
  });

  header.querySelector('#logoutBtn')?.addEventListener('click', requestLogout);
  header.querySelector('#mobileLogoutBtn')?.addEventListener('click', () => {
    closeDrawer();
    requestLogout();
  });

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
      onNavigate('dashboard');
    } else {
      onNavigate(store.getState().activeView, true, true);
    }
  });
}
