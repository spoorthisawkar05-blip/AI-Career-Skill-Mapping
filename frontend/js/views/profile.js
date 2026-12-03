/* Student Registration & Profile View */

import { PathPilotAPI } from '../api.js';
import { EDUCATION_LEVELS, LEARNING_STYLES, PREFERRED_DOMAINS, STUDY_FIELDS, WEEKLY_HOUR_OPTIONS } from '../data/questions.js';
import { DEMO_PERSONAS } from '../data/skills.js';
import { store } from '../store.js';
import { downloadJson, esc, showToast } from '../utils.js';

export function renderProfileView(container, navigate) {
  const state = store.getState();
  const p = state.profile;

  container.innerHTML = `
    <section class="shell view-section">
      <div class="view-header">
        <div>
          <span class="eyebrow">STUDENT PROFILE &amp; REGISTRATION</span>
          <h1>Your Student Identity &amp; Preferences</h1>
          <p class="muted" style="margin:6px 0 0">Register your details locally or load a demo student persona to test the ecosystem.</p>
        </div>
        <div class="row-wrap">
          <button type="button" class="btn btn-light btn-sm" data-go="account">My Account</button>
          <button type="button" class="btn btn-light btn-sm" data-go="resume">My Resume</button>
          <button type="button" class="btn btn-light btn-sm" id="exportProfileBtn">Export Profile JSON</button>
          <button type="button" class="btn btn-ghost btn-sm" id="resetAllBtn" style="color:var(--rose-ink)">Reset Demo Data</button>
        </div>
      </div>

      <div class="card" style="margin-bottom:22px">
        <div class="row-between" style="margin-bottom:12px">
          <div>
            <strong>Quick Demo Personas (Illustrative Profiles)</strong>
            <p class="muted" style="font-size:.86rem;margin:2px 0 0">Populate realistic student profiles, skills, and study logs in one click for live demos.</p>
          </div>
          <span class="pill pill-brand">Demo Helper</span>
        </div>
        <div class="grid-3">
          ${DEMO_PERSONAS.map((persona) => `
            <div class="card card-compact" style="background:var(--paper)">
              <div class="row-between" style="margin-bottom:6px">
                <strong>${esc(persona.profile.fullName)}</strong>
                <span class="pill pill-neutral">${esc(persona.profile.education)}</span>
              </div>
              <p class="muted" style="font-size:.82rem;margin-bottom:12px">
                ${esc(persona.profile.fieldStudy)} · ${esc(persona.profile.preferredDomain)} · ${Object.keys(persona.skills).length} skills
              </p>
              <button type="button" class="btn btn-light btn-sm" data-load-persona="${esc(persona.id)}">
                Load ${esc(persona.profile.fullName.split(' ')[0])}
              </button>
            </div>
          `).join('')}
        </div>
      </div>

      <form id="profileForm" class="card stack-md" novalidate>
        <div class="row-between">
          <h3>Student Details</h3>
          <span class="pill pill-neutral">Saved locally in browser</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="profName">Full Name <span aria-hidden="true">*</span></label>
            <input id="profName" class="input" type="text" required placeholder="e.g., Ananya Rao" value="${esc(p.fullName)}">
          </div>
          <div class="field">
            <label for="profEmail">Student Email <span aria-hidden="true">*</span></label>
            <input id="profEmail" class="input" type="email" required placeholder="e.g., ananya@college.edu" value="${esc(p.email)}">
          </div>
          <div class="field">
            <label for="profInstitution">College / Institution</label>
            <input id="profInstitution" class="input" type="text" placeholder="e.g., Institute of Technology" value="${esc(p.institution)}">
          </div>
          <div class="field">
            <label for="profYear">Current Year / Semester</label>
            <input id="profYear" class="input" type="text" placeholder="e.g., 2nd Year · Sem 4" value="${esc(p.yearTerm)}">
          </div>
          <div class="field">
            <label for="profEducation">Education Level <span aria-hidden="true">*</span></label>
            <select id="profEducation" class="select" required>
              <option value="">Choose education level</option>
              ${EDUCATION_LEVELS.map((lvl) => `<option value="${esc(lvl)}" ${p.education === lvl ? 'selected' : ''}>${esc(lvl)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="profField">Area of Study <span aria-hidden="true">*</span></label>
            <select id="profField" class="select" required>
              <option value="">Choose area of study</option>
              ${STUDY_FIELDS.map((f) => `<option value="${esc(f)}" ${p.fieldStudy === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="profDomain">Preferred Career Domain</label>
            <select id="profDomain" class="select">
              ${PREFERRED_DOMAINS.map((d) => `<option value="${esc(d)}" ${p.preferredDomain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="profHours">Weekly Learning Availability</label>
            <select id="profHours" class="select">
              ${WEEKLY_HOUR_OPTIONS.map((opt) => `<option value="${opt.value}" ${Number(p.weeklyHours) === opt.value ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="profStyle">Preferred Learning Style</label>
            <select id="profStyle" class="select">
              ${LEARNING_STYLES.map((s) => `<option value="${esc(s)}" ${p.learningStyle === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="profGithub">GitHub or Portfolio URL (optional)</label>
            <input id="profGithub" class="input" type="url" placeholder="https://github.com/username" value="${esc(p.githubUrl)}">
          </div>
        </div>

        <div class="field">
          <label for="profBio">Career Goals / Short Bio (optional)</label>
          <textarea id="profBio" class="textarea" rows="3" placeholder="Briefly describe what kind of projects or roles excite you...">${esc(p.bio)}</textarea>
        </div>

        <p class="form-error" id="profileError" role="alert"></p>

        <div class="row-between">
          <button type="button" class="btn btn-light" data-go="assessment">Go to 5-Step Assessment →</button>
          <button type="submit" class="btn btn-primary">Save Student Profile</button>
        </div>
      </form>
    </section>
  `;

  container.querySelectorAll('[data-load-persona]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const persona = store.loadDemoPersona(btn.dataset.loadPersona);
      showToast(`Loaded demo persona: ${persona.profile.fullName}`);
      renderProfileView(container, navigate);
    });
  });

  container.querySelector('#exportProfileBtn')?.addEventListener('click', () => {
    downloadJson('pathpilot-student-profile.json', store.getState());
    showToast('Exported local profile snapshot as JSON.');
  });

  container.querySelector('#resetAllBtn')?.addEventListener('click', () => {
    store.resetAll();
    showToast('Demo profile and progress cleared.');
    renderProfileView(container, navigate);
  });

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.go));
  });

  container.querySelector('#profileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = container.querySelector('#profileError');
    const fullName = container.querySelector('#profName').value.trim();
    const email = container.querySelector('#profEmail').value.trim();
    const education = container.querySelector('#profEducation').value;
    const fieldStudy = container.querySelector('#profField').value;
    const githubUrl = container.querySelector('#profGithub').value.trim();

    if (!fullName || fullName.length < 2) {
      errEl.textContent = 'Please enter your full name (at least 2 characters).';
      container.querySelector('#profName').focus();
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errEl.textContent = 'Please enter a valid student email address.';
      container.querySelector('#profEmail').focus();
      return;
    }
    if (!education || !fieldStudy) {
      errEl.textContent = 'Please select your education level and area of study.';
      return;
    }
    if (githubUrl && !/^https?:\/\/.+/i.test(githubUrl)) {
      errEl.textContent = 'Portfolio URL should start with http:// or https://.';
      container.querySelector('#profGithub').focus();
      return;
    }

    errEl.textContent = '';
    const updated = {
      fullName,
      email,
      institution: container.querySelector('#profInstitution').value.trim(),
      yearTerm: container.querySelector('#profYear').value.trim(),
      education,
      fieldStudy,
      preferredDomain: container.querySelector('#profDomain').value,
      weeklyHours: Number(container.querySelector('#profHours').value) || 6,
      learningStyle: container.querySelector('#profStyle').value,
      githubUrl,
      bio: container.querySelector('#profBio').value.trim()
    };

    store.updateProfile(updated);
    await PathPilotAPI.saveStudentProfile(updated);
    showToast('Student profile saved!');
  });
}
