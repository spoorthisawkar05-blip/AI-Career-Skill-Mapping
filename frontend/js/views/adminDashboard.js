/* Administrator Platform Dashboard (Exclusive Platform-Wide Editing Controls) */

import { PathPilotAPI, getApiMode } from '../api.js';
import { CAREER_CATALOG } from '../data/careers.js';
import { SKILL_CATALOG, SKILL_CATEGORIES } from '../data/skills.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

const OUTLOOK_TIERS = [
  'High Student Demand (Demo Tier)',
  'Rapidly Emerging (Demo Tier)',
  'Steady Entry Track (Demo Tier)',
  'Consistent Demand (Demo Tier)',
  'Critical Growth Area (Demo Tier)',
  'Selective Competitive Track (Demo Tier)'
];

export function renderAdminDashboardView(container, navigate) {
  function render() {
    const state = store.getState();
    const admin = state.adminAccount;
    const postings = state.companyPostings || [];
    const customSkills = state.adminSkills || [];
    const totalSkills = SKILL_CATALOG.length + customSkills.length;

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">ADMINISTRATOR CONTROL PANEL (DEMO)</span>
            <h1>Platform Governance &amp; Taxonomy</h1>
            <p class="muted" style="margin:6px 0 0">
              Signed in as <strong>${esc(admin.displayName)}</strong>. Platform-wide taxonomy and approval controls are restricted to Admin role.
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="account">Admin Account</button>
            <button type="button" class="btn btn-light btn-sm" data-go="recommendations">Preview Career Catalog</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:22px">
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Career Tracks</span>
            <span class="kpi-value" style="color:var(--brand)">${CAREER_CATALOG.length}</span>
            <small class="muted">Active catalog roles</small>
          </div>
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Platform Skills</span>
            <span class="kpi-value">${totalSkills}</span>
            <small class="muted">${customSkills.length} admin-added</small>
          </div>
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Company Postings</span>
            <span class="kpi-value">${postings.length}</span>
            <small class="muted">${postings.filter((p) => p.status === 'Pending Review').length} pending review</small>
          </div>
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Integration Mode</span>
            <span style="font-size:1.15rem;font-weight:800">${getApiMode() === 'local-demo' ? 'Local Demo' : 'Remote API'}</span>
            <small class="muted">Client demo safeguard active</small>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:22px;align-items:start">
          <!-- Admin-Only: Skills Taxonomy Management -->
          <section class="card stack-md">
            <div>
              <h3>Platform Skills Taxonomy</h3>
              <p class="muted" style="font-size:.86rem;margin:4px 0 0">Add platform-wide skills so students can select them in Assessments and Skill Gaps.</p>
            </div>
            <form id="adminSkillForm" class="stack-sm" novalidate>
              <div class="grid-2">
                <div class="field">
                  <label for="adminSkillName">Skill Name <span aria-hidden="true">*</span></label>
                  <input id="adminSkillName" class="input" type="text" required placeholder="e.g., TypeScript">
                </div>
                <div class="field">
                  <label for="adminSkillCat">Category</label>
                  <select id="adminSkillCat" class="select">
                    ${SKILL_CATEGORIES.filter((c) => c !== 'All').map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                </div>
              </div>
              <p class="form-error" id="adminSkillErr" role="alert"></p>
              <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start">+ Add Platform Skill</button>
            </form>

            <div>
              <strong style="display:block;font-size:.88rem;margin-bottom:8px">Admin-Added Skills (${customSkills.length})</strong>
              ${customSkills.length ? `
                <div class="row-wrap">
                  ${customSkills.map((s) => `
                    <span class="pill pill-brand" style="gap:8px">
                      ${esc(s.name)} (${esc(s.category)})
                      <button type="button" data-remove-admin-skill="${esc(s.id)}" aria-label="Remove ${esc(s.name)}"
                        style="border:0;background:none;cursor:pointer;font-weight:800;padding:0">✕</button>
                    </span>
                  `).join('')}
                </div>
              ` : `<p class="muted" style="font-size:.84rem;margin:0">No custom platform skills added yet.</p>`}
            </div>
          </section>

          <!-- Admin-Only: Moderate Company Postings -->
          <section class="card stack-md">
            <div>
              <h3>Moderate Company Opportunity Postings</h3>
              <p class="muted" style="font-size:.86rem;margin:4px 0 0">Approve, hold for review, or archive company demo postings.</p>
            </div>
            ${postings.length ? `
              <div class="stack-sm">
                ${postings.map((post) => {
                  const statusClass = post.status === 'Approved' ? 'pill-mint' : post.status === 'Archived' ? 'pill-neutral' : 'pill-amber';
                  return `
                    <div style="padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
                      <div class="row-between" style="margin-bottom:6px">
                        <strong>${esc(post.title)}</strong>
                        <span class="pill ${statusClass}">${esc(post.status)}</span>
                      </div>
                      <small class="muted" style="display:block;margin-bottom:8px">${esc(post.domain)} · ${esc(post.workMode)}</small>
                      <div class="row-wrap">
                        <button type="button" class="btn btn-mint btn-sm" data-set-status="${esc(post.id)}" data-status="Approved">Approve</button>
                        <button type="button" class="btn btn-light btn-sm" data-set-status="${esc(post.id)}" data-status="Pending Review">Pending</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-set-status="${esc(post.id)}" data-status="Archived">Archive</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<div class="empty-state">No company postings submitted.</div>`}
          </section>
        </div>

        <!-- Admin-Only: Career Catalog Outlook Tier Overrides -->
        <section class="card stack-md">
          <div>
            <h3>Career Track Demo Tier Governance</h3>
            <p class="muted" style="font-size:.86rem;margin:4px 0 0">Adjust qualitative demo demand tiers shown on the Career Recommendations view.</p>
          </div>
          <div class="grid-2">
            ${CAREER_CATALOG.map((c) => {
              const currentOutlook = state.adminCareerOverrides?.[c.id] || c.illustrativeOutlook;
              return `
                <div class="row-between" style="padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
                  <div>
                    <strong>${c.icon} ${esc(c.title)}</strong>
                    <small class="muted" style="display:block">${esc(c.domain)}</small>
                  </div>
                  <select class="select" style="width:auto;max-width:240px;font-size:.82rem" data-career-outlook="${esc(c.id)}" aria-label="Outlook tier for ${esc(c.title)}">
                    ${OUTLOOK_TIERS.map((tier) => `<option value="${esc(tier)}" ${currentOutlook === tier ? 'selected' : ''}>${esc(tier)}</option>`).join('')}
                  </select>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    container.querySelector('#adminSkillForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#adminSkillErr');
      const name = container.querySelector('#adminSkillName').value.trim();
      const category = container.querySelector('#adminSkillCat').value;
      if (!name || name.length < 2) {
        err.textContent = 'Please enter a valid skill name.';
        return;
      }
      const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id || SKILL_CATALOG.some((s) => s.id === id)) {
        err.textContent = 'That skill already exists in the base catalog.';
        return;
      }
      const added = store.addAdminSkill({ id, name, category });
      if (!added) {
        err.textContent = 'That skill has already been added.';
        return;
      }
      await PathPilotAPI.addAdminSkill({ name, category });
      err.textContent = '';
      showToast(`Added "${name}" to platform skills taxonomy.`);
      render();
    });

    container.querySelectorAll('[data-remove-admin-skill]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.removeAdminSkill;
        await PathPilotAPI.removeAdminSkill(id);
        store.removeAdminSkill(id);
        showToast('Removed custom platform skill.');
        render();
      });
    });

    container.querySelectorAll('[data-set-status]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.setStatus;
        const status = btn.dataset.status;
        await PathPilotAPI.setPostingStatus(id, status);
        store.setPostingStatus(id, status);
        showToast(`Posting marked as ${status}.`);
        render();
      });
    });

    container.querySelectorAll('[data-career-outlook]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        await PathPilotAPI.setCareerOutlookOverride(sel.dataset.careerOutlook, sel.value);
        store.setCareerOutlookOverride(sel.dataset.careerOutlook, sel.value);
        showToast('Updated career track demo tier.');
      });
    });
  }

  render();
}
