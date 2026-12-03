/* Company Partner Dashboard (Scoped to Own Account & Opportunity Postings) */

import { PathPilotAPI } from '../api.js';
import { PREFERRED_DOMAINS } from '../data/questions.js';
import { DEMO_PERSONAS } from '../data/skills.js';
import { getSkillName } from '../engine.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

export function renderCompanyDashboardView(container, navigate) {
  function render() {
    const state = store.getState();
    const company = state.companyAccount;
    const postings = state.companyPostings || [];

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">COMPANY PARTNER DASHBOARD (DEMO)</span>
            <h1>${esc(company.companyName || 'Company Workspace')}</h1>
            <p class="muted" style="margin:6px 0 0">
              Manage your organization's role postings and inspect illustrative student readiness samples.
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="account">Edit Company Account</button>
          </div>
        </div>

        <div class="grid-3" style="margin-bottom:22px">
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Active Role Postings</span>
            <span class="kpi-value" style="color:var(--brand)">${postings.length}</span>
            <small class="muted">${postings.filter((p) => p.status === 'Approved').length} approved (demo status)</small>
          </div>
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Primary Contact</span>
            <span style="font-size:1.1rem;font-weight:750">${esc(company.contactName || 'Not set')}</span>
            <small class="muted">${esc(company.workEmail || 'Update in My Account')}</small>
          </div>
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Industry Focus</span>
            <span style="font-size:1.1rem;font-weight:750">${esc(company.industry || 'General Tech')}</span>
            <small class="muted">Company role: own postings only</small>
          </div>
        </div>

        <div class="grid-2" style="align-items:start">
          <section class="card stack-md">
            <div>
              <h3>Post a New Opportunity (Demo)</h3>
              <p class="muted" style="font-size:.86rem;margin:4px 0 0">New postings are submitted for platform admin review in this demo workflow.</p>
            </div>
            <form id="newPostingForm" class="stack-sm" novalidate>
              <div class="field">
                <label for="postTitle">Role Title <span aria-hidden="true">*</span></label>
                <input id="postTitle" class="input" type="text" required placeholder="e.g., Junior AI &amp; Web Intern">
              </div>
              <div class="grid-2">
                <div class="field">
                  <label for="postDomain">Domain</label>
                  <select id="postDomain" class="select">
                    ${PREFERRED_DOMAINS.filter((d) => d !== 'Still Exploring').map((d) => `<option value="${esc(d)}">${esc(d)}</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="postMode">Work Mode</label>
                  <select id="postMode" class="select">
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="postSkills">Target Skills (comma-separated) <span aria-hidden="true">*</span></label>
                <input id="postSkills" class="input" type="text" required placeholder="e.g., JavaScript, SQL, REST APIs">
              </div>
              <p class="form-error" id="postingError" role="alert"></p>
              <button type="submit" class="btn btn-primary btn-sm" style="align-self:flex-start">+ Submit Role Posting</button>
            </form>
          </section>

          <section class="card stack-md">
            <div class="row-between">
              <h3>Your Organization Postings</h3>
              <span class="pill pill-neutral">${postings.length} total</span>
            </div>
            ${postings.length ? `
              <div class="stack-sm">
                ${postings.map((post) => {
                  const statusClass = post.status === 'Approved' ? 'pill-mint' : post.status === 'Archived' ? 'pill-neutral' : 'pill-amber';
                  return `
                    <div style="padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
                      <div class="row-between" style="margin-bottom:6px">
                        <strong>${esc(post.title)}</strong>
                        <span class="pill ${statusClass}">${esc(post.status)}</span>
                      </div>
                      <p class="muted" style="font-size:.82rem;margin:0 0 8px">${esc(post.domain)} · ${esc(post.workMode)}</p>
                      <div class="row-wrap" style="margin-bottom:10px">
                        ${(post.requiredSkills || []).map((s) => `<span class="pill pill-neutral">${esc(s)}</span>`).join('')}
                      </div>
                      <button type="button" class="btn btn-ghost btn-sm" data-delete-post="${esc(post.id)}" style="color:var(--rose-ink);padding-left:0">
                        Remove Posting
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `<div class="empty-state">No postings yet. Create one using the form.</div>`}
          </section>
        </div>

        <section class="card stack-md" style="margin-top:22px">
          <div class="row-between">
            <div>
              <h3>Illustrative Student Talent Snapshot (Demo Data)</h3>
              <p class="muted" style="font-size:.86rem;margin:2px 0 0">Sample anonymized demo personas showing skill readiness across tracks.</p>
            </div>
            <span class="pill pill-brand">Illustrative Demo Only</span>
          </div>
          <div class="grid-3">
            ${DEMO_PERSONAS.map((persona) => {
              const topSkills = Object.entries(persona.skills).sort((a, b) => b[1] - a[1]).slice(0, 4);
              return `
                <div style="padding:14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
                  <strong>${esc(persona.profile.preferredDomain)} Candidate</strong>
                  <small class="muted" style="display:block;margin-bottom:8px">${esc(persona.profile.education)} · ${esc(persona.profile.fieldStudy)}</small>
                  <div class="row-wrap">
                    ${topSkills.map(([id, lvl]) => `<span class="pill pill-mint">${esc(getSkillName(id))} ${lvl}%</span>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      </section>
    `;

    container.querySelector('[data-go="account"]')?.addEventListener('click', () => navigate('account'));

    container.querySelector('#newPostingForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#postingError');
      const title = container.querySelector('#postTitle').value.trim();
      const skillsRaw = container.querySelector('#postSkills').value.trim();

      if (!title || title.length < 3) {
        err.textContent = 'Please enter a valid role title (at least 3 characters).';
        return;
      }
      const requiredSkills = skillsRaw.split(',').map((s) => s.trim()).filter(Boolean);
      if (!requiredSkills.length) {
        err.textContent = 'Please enter at least one required skill.';
        return;
      }

      err.textContent = '';
      const payload = {
        title,
        domain: container.querySelector('#postDomain').value,
        workMode: container.querySelector('#postMode').value,
        requiredSkills
      };
      const apiRes = await PathPilotAPI.addCompanyPosting(payload);
      if (apiRes?.posting) {
        store.setState({ companyPostings: [apiRes.posting, ...(store.getState().companyPostings || [])] });
      } else {
        store.addCompanyPosting(payload);
      }
      showToast('Role posting added (Pending Admin Review in demo).');
      render();
    });

    container.querySelectorAll('[data-delete-post]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.deletePost;
        await PathPilotAPI.deleteCompanyPosting(id);
        store.deleteCompanyPosting(id);
        showToast('Posting removed.');
        render();
      });
    });
  }

  render();
}
