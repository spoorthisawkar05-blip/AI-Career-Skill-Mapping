/* Multi-Step Student Onboarding Flow (MongoDB-Aware, Zero Fake Persistence) */

import { PathPilotAPI } from '../api.js';
import { mountSkillSelector } from '../components/skillSelector.js';
import { CAREER_CATALOG } from '../data/careers.js';
import {
  EDUCATION_LEVELS,
  EXPERIENCE_LEVELS,
  GRADUATION_YEARS,
  LEARNING_STYLES,
  PLACEMENT_PRIORITIES,
  PREFERRED_DOMAINS,
  STUDY_FIELDS,
  WEEKLY_HOUR_OPTIONS
} from '../data/questions.js';
import { INTEREST_CATALOG } from '../data/skills.js';
import { getInterestLabel, getSkillName } from '../engine.js';
import { getSessionUser, store } from '../store.js';
import { esc, showToast } from '../utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s()-]{7,18}$/;

function isValidPhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  return PHONE_RE.test(String(value || '')) && digits.length >= 7 && digits.length <= 15;
}

const ONBOARDING_STEPS = [
  { title: 'Identity & Institution', subtitle: 'Name, contact & campus' },
  { title: 'Academic Track', subtitle: 'Degree, branch & grad year' },
  { title: 'Interests & Target Role', subtitle: 'Career focus areas' },
  { title: 'Skills & Experience', subtitle: 'Current proficiency' },
  { title: 'Goals & Priorities', subtitle: 'Learning & placement prep' },
  { title: 'Review & Submit', subtitle: 'Confirm before saving' }
];

export function renderOnboardingView(container, navigate) {
  const state = store.getState();
  const sessionUser = getSessionUser();
  const p = state.profile || {};

  // Component-local draft (never written to localStorage/sessionStorage until server confirms MongoDB save)
  const draft = {
    fullName: p.fullName || sessionUser?.fullName || '',
    email: p.email || sessionUser?.email || '',
    phone: p.phone || '',
    institution: p.institution || '',
    education: p.education || '',
    fieldStudy: p.fieldStudy || '',
    graduationYear: p.graduationYear || '',
    yearTerm: p.yearTerm || '',
    interests: [...(state.interests || [])],
    preferredDomain: p.preferredDomain || 'Still Exploring',
    targetCareerId: state.targetCareerId || 'fullstack-dev',
    experienceLevel: p.experienceLevel || '',
    skills: { ...(state.skills || {}) },
    weeklyHours: Number(p.weeklyHours) || 6,
    learningStyle: p.learningStyle || LEARNING_STYLES[0],
    learningGoal: p.learningGoal || '',
    placementPriorities: [...(p.placementPriorities || [])]
  };

  let step = 0;
  let submissionOutcome = null; // null | { saved: true } | { saved: false, reason: string }
  let isSaving = false;

  function render() {
    if (submissionOutcome) {
      renderCompletionState();
      return;
    }

    const pct = Math.round(((step + 1) / ONBOARDING_STEPS.length) * 100);

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">STUDENT ONBOARDING · PATHPILOT</span>
            <h1>Set Up Your Career &amp; Placement Profile</h1>
            <p class="muted" style="margin:6px 0 0">
              Complete all steps to personalize your PathPilot Student Dashboard and AI recommendations.
            </p>
          </div>
          <button type="button" class="btn btn-light btn-sm" data-go="dashboard">← Back to Dashboard</button>
        </div>

        <div class="assessment-shell">
          <aside class="assessment-sidebar card">
            <div class="row-between" style="margin-bottom:8px">
              <strong>Step ${step + 1} of ${ONBOARDING_STEPS.length}</strong>
              <span class="pill pill-brand">${pct}%</span>
            </div>
            <div class="bar"><span style="width:${pct}%"></span></div>

            <div class="stepper-list" role="tablist" aria-label="Onboarding steps">
              ${ONBOARDING_STEPS.map((s, idx) => `
                <button type="button" class="stepper-item ${idx === step ? 'active' : idx < step ? 'done' : ''}" data-onb-step="${idx}">
                  <span class="stepper-dot">${idx < step ? '✓' : idx + 1}</span>
                  <div>
                    <strong style="display:block;font-size:.9rem">${esc(s.title)}</strong>
                    <small class="muted">${esc(s.subtitle)}</small>
                  </div>
                </button>
              `).join('')}
            </div>

            <div style="margin-top:16px;padding:12px 14px;border-radius:12px;background:var(--paper);font-size:.82rem" class="muted">
              <strong style="color:var(--ink);display:block;margin-bottom:4px">Database Persistence Policy</strong>
              Your onboarding profile is only marked saved when the Express backend confirms persistence to MongoDB.
            </div>
          </aside>

          <div class="card">
            <form id="onboardingForm" novalidate>
              ${renderStepContent()}

              <p class="form-error" id="onboardingError" role="alert" style="margin-top:14px"></p>

              <div class="row-between" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
                <button type="button" class="btn btn-light ${step === 0 ? 'hidden' : ''}" id="onbBackBtn">← Back</button>
                <div style="margin-left:auto" class="row-wrap">
                  ${step < ONBOARDING_STEPS.length - 1
                    ? `<button type="button" class="btn btn-primary" id="onbNextBtn">Continue →</button>`
                    : `<button type="submit" class="btn btn-primary" id="onbSubmitBtn" ${isSaving ? 'disabled' : ''}>
                        ${isSaving ? 'Saving to MongoDB...' : 'Complete Onboarding ✓'}
                      </button>`}
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>
    `;

    bindEvents();
  }

  function renderStepContent() {
    if (step === 0) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 1 · Identity &amp; Institution</span>
            <h2 style="margin-top:10px">Tell us who you are and where you study</h2>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="onbName">Full Name <span aria-hidden="true">*</span></label>
              <input id="onbName" class="input" type="text" required value="${esc(draft.fullName)}" placeholder="e.g., Ananya Rao">
            </div>
            <div class="field">
              <label for="onbEmail">Email Address <span aria-hidden="true">*</span></label>
              <input id="onbEmail" class="input" type="email" required value="${esc(draft.email)}" placeholder="e.g., ananya@university.edu">
            </div>
            <div class="field">
              <label for="onbPhone">Phone Number <span aria-hidden="true">*</span></label>
              <input id="onbPhone" class="input" type="tel" required value="${esc(draft.phone)}" placeholder="e.g., +91 98765 43210">
            </div>
            <div class="field">
              <label for="onbInstitution">College / Institution <span aria-hidden="true">*</span></label>
              <input id="onbInstitution" class="input" type="text" required value="${esc(draft.institution)}" placeholder="e.g., GM University">
            </div>
          </div>
        </div>
      `;
    }

    if (step === 1) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 2 · Academic Track</span>
            <h2 style="margin-top:10px">Degree, branch, and graduation year</h2>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="onbDegree">Degree / Education Level <span aria-hidden="true">*</span></label>
              <select id="onbDegree" class="select" required>
                <option value="">Choose degree or level</option>
                ${EDUCATION_LEVELS.map((l) => `<option value="${esc(l)}" ${draft.education === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="onbBranch">Branch / Field of Study <span aria-hidden="true">*</span></label>
              <select id="onbBranch" class="select" required>
                <option value="">Choose branch or study field</option>
                ${STUDY_FIELDS.map((f) => `<option value="${esc(f)}" ${draft.fieldStudy === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="onbGradYear">Expected Graduation Year <span aria-hidden="true">*</span></label>
              <select id="onbGradYear" class="select" required>
                <option value="">Choose graduation year</option>
                ${GRADUATION_YEARS.map((y) => `<option value="${esc(y)}" ${String(draft.graduationYear) === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="onbYearTerm">Current Year / Semester (optional)</label>
              <input id="onbYearTerm" class="input" type="text" value="${esc(draft.yearTerm)}" placeholder="e.g., 3rd Year · Sem 6">
            </div>
          </div>
        </div>
      `;
    }

    if (step === 2) {
      const interestSet = new Set(draft.interests);
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 3 · Career Interests &amp; Target Role</span>
            <h2 style="margin-top:10px">What career direction excites you?</h2>
            <p class="muted" style="margin:6px 0 0">Choose 1 to 4 interest areas (${draft.interests.length}/4 selected) and pick your target role.</p>
          </div>
          <div class="field">
            <span class="field-label">Career Interests <span aria-hidden="true">*</span></span>
            <div class="choices">
              ${INTEREST_CATALOG.map((item) => `
                <button type="button" class="choice ${interestSet.has(item.id) ? 'selected' : ''}"
                  data-onb-interest="${esc(item.id)}" aria-pressed="${interestSet.has(item.id)}">
                  ${item.icon} ${esc(item.label)}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="onbDomain">Preferred Career Domain</label>
              <select id="onbDomain" class="select">
                ${PREFERRED_DOMAINS.map((d) => `<option value="${esc(d)}" ${draft.preferredDomain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="onbTargetRole">Target Career Role <span aria-hidden="true">*</span></label>
              <select id="onbTargetRole" class="select" required>
                ${CAREER_CATALOG.map((c) => `<option value="${esc(c.id)}" ${draft.targetCareerId === c.id ? 'selected' : ''}>${c.icon} ${esc(c.title)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      `;
    }

    if (step === 3) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 4 · Current Skills &amp; Experience Level</span>
            <h2 style="margin-top:10px">Rate your current skills and experience</h2>
          </div>
          <div class="field">
            <label for="onbExp">Overall Experience Level <span aria-hidden="true">*</span></label>
            <select id="onbExp" class="select" required>
              <option value="">Choose experience level</option>
              ${EXPERIENCE_LEVELS.map((lvl) => `<option value="${esc(lvl)}" ${draft.experienceLevel === lvl ? 'selected' : ''}>${esc(lvl)}</option>`).join('')}
            </select>
          </div>
          <div>
            <span class="field-label" style="display:block;margin-bottom:6px">Current Skills (select at least 2) <span aria-hidden="true">*</span></span>
            <div id="onbSkillMount"></div>
          </div>
        </div>
      `;
    }

    if (step === 4) {
      const prioritySet = new Set(draft.placementPriorities);
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 5 · Learning Goals &amp; Placement Priorities</span>
            <h2 style="margin-top:10px">Define your study pace and placement focus</h2>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="onbHours">Weekly Learning Availability</label>
              <select id="onbHours" class="select">
                ${WEEKLY_HOUR_OPTIONS.map((o) => `<option value="${o.value}" ${Number(draft.weeklyHours) === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="onbLearnStyle">Preferred Learning Format</label>
              <select id="onbLearnStyle" class="select">
                ${LEARNING_STYLES.map((s) => `<option value="${esc(s)}" ${draft.learningStyle === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="onbGoal">Primary Learning Goal <span aria-hidden="true">*</span></label>
            <textarea id="onbGoal" class="textarea" rows="3" required placeholder="e.g., Build two full-stack projects and master SQL/DSA before campus placement drives.">${esc(draft.learningGoal)}</textarea>
          </div>
          <div class="field">
            <span class="field-label">Placement-Preparation Priorities (choose at least 1) <span aria-hidden="true">*</span></span>
            <div class="choices">
              ${PLACEMENT_PRIORITIES.map((item) => `
                <button type="button" class="choice ${prioritySet.has(item) ? 'selected' : ''}"
                  data-onb-priority="${esc(item)}" aria-pressed="${prioritySet.has(item)}">
                  ${prioritySet.has(item) ? '✓ ' : '+ '}${esc(item)}
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    const targetCareer = CAREER_CATALOG.find((c) => c.id === draft.targetCareerId) || CAREER_CATALOG[0];
    const skillEntries = Object.entries(draft.skills || {});

    return `
      <div class="stack-md">
        <div>
          <span class="eyebrow">Step 6 · Review &amp; Confirm</span>
          <h2 style="margin-top:10px">Review your onboarding details</h2>
          <p class="muted" style="margin:6px 0 0">Click any Edit button to adjust a section before saving to MongoDB.</p>
        </div>

        <div class="grid-2">
          <div class="card card-compact" style="background:var(--paper)">
            <div class="row-between" style="margin-bottom:8px">
              <strong>1. Identity &amp; Institution</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-onb-step="0">Edit</button>
            </div>
            <p class="muted" style="font-size:.86rem;margin:0">
              <strong>${esc(draft.fullName)}</strong><br>
              ${esc(draft.email)} · ${esc(draft.phone)}<br>
              ${esc(draft.institution)}
            </p>
          </div>

          <div class="card card-compact" style="background:var(--paper)">
            <div class="row-between" style="margin-bottom:8px">
              <strong>2. Academic Track</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-onb-step="1">Edit</button>
            </div>
            <p class="muted" style="font-size:.86rem;margin:0">
              ${esc(draft.education)} in <strong>${esc(draft.fieldStudy)}</strong><br>
              Class of ${esc(draft.graduationYear)}${draft.yearTerm ? ` (${esc(draft.yearTerm)})` : ''}
            </p>
          </div>

          <div class="card card-compact" style="background:var(--paper)">
            <div class="row-between" style="margin-bottom:8px">
              <strong>3. Interests &amp; Target Role</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-onb-step="2">Edit</button>
            </div>
            <p class="muted" style="font-size:.86rem;margin:0">
              Target: <strong>${esc(targetCareer.title)}</strong><br>
              Domain: ${esc(draft.preferredDomain)}<br>
              Interests: ${esc(draft.interests.map(getInterestLabel).join(', '))}
            </p>
          </div>

          <div class="card card-compact" style="background:var(--paper)">
            <div class="row-between" style="margin-bottom:8px">
              <strong>4. Skills &amp; Experience</strong>
              <button type="button" class="btn btn-ghost btn-sm" data-onb-step="3">Edit</button>
            </div>
            <p class="muted" style="font-size:.86rem;margin:0">
              Level: <strong>${esc(draft.experienceLevel)}</strong><br>
              Skills (${skillEntries.length}): ${esc(skillEntries.slice(0, 5).map(([id, lvl]) => `${getSkillName(id)} (${lvl}%)`).join(', '))}${skillEntries.length > 5 ? ` +${skillEntries.length - 5} more` : ''}
            </p>
          </div>
        </div>

        <div class="card card-compact" style="background:var(--paper)">
          <div class="row-between" style="margin-bottom:8px">
            <strong>5. Learning Goals &amp; Placement Priorities</strong>
            <button type="button" class="btn btn-ghost btn-sm" data-onb-step="4">Edit</button>
          </div>
          <p class="muted" style="font-size:.86rem;margin:0 0 8px">
            Pace: <strong>${draft.weeklyHours} hrs/week</strong> · Format: ${esc(draft.learningStyle)}<br>
            Goal: ${esc(draft.learningGoal)}
          </p>
          <div class="row-wrap">
            ${draft.placementPriorities.map((pr) => `<span class="pill pill-brand">${esc(pr)}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderCompletionState() {
    if (submissionOutcome.saved) {
      container.innerHTML = `
        <section class="shell view-section">
          <div class="card stack-md" style="max-width:720px;margin:16px auto;border-color:var(--mint-ink)">
            <span class="pill pill-mint" style="align-self:flex-start">✓ Saved to MongoDB</span>
            <h1>Student Onboarding Complete!</h1>
            <p class="muted" style="margin:0">
              Your profile, academic details, skills, learning goals, and placement priorities for
              <strong>${esc(draft.fullName)}</strong> have been confirmed and persisted to MongoDB.
            </p>
            <div class="row-wrap">
              <button type="button" class="btn btn-primary" data-go="dashboard">Open Student Dashboard →</button>
              <button type="button" class="btn btn-light" data-go="recommendations">View AI Career Recommendations</button>
            </div>
          </div>
        </section>
      `;
    } else {
      container.innerHTML = `
        <section class="shell view-section">
          <div class="card stack-md" style="max-width:740px;margin:16px auto;border-color:var(--amber-ink)">
            <span class="pill pill-amber" style="align-self:flex-start">⚠ Not Saved — MongoDB Unavailable</span>
            <h1>Profile Could Not Be Saved to Database</h1>
            <p class="muted" style="margin:0">
              ${esc(submissionOutcome.reason)}
            </p>
            <div style="padding:14px;border-radius:12px;background:var(--amber-bg);color:var(--amber-ink);font-size:.88rem">
              <strong>Persistence Guarantee:</strong> PathPilot did <strong>not</strong> silently store your onboarding profile to local files, sessionStorage, or a fake database. Your inputs remain only in this view's active memory.
            </div>
            <div class="row-wrap">
              <button type="button" class="btn btn-primary" id="retrySaveBtn">Retry Save to MongoDB</button>
              <button type="button" class="btn btn-light" id="backToReviewBtn">← Back to Review</button>
              <button type="button" class="btn btn-mint" id="exploreUnsavedDemoBtn">Explore Dashboard in Unsaved Demo Mode →</button>
            </div>
          </div>
        </section>
      `;
    }

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    container.querySelector('#retrySaveBtn')?.addEventListener('click', () => {
      submitOnboarding();
    });

    container.querySelector('#backToReviewBtn')?.addEventListener('click', () => {
      submissionOutcome = null;
      step = 5;
      render();
    });

    container.querySelector('#exploreUnsavedDemoBtn')?.addEventListener('click', () => {
      store.setUnsavedDemoPreview({
        assessmentCompleted: true,
        activePersonaLabel: 'Unsaved Demo Mode (Not Saved to DB)',
        profile: {
          fullName: draft.fullName,
          email: draft.email,
          phone: draft.phone,
          institution: draft.institution,
          education: draft.education,
          fieldStudy: draft.fieldStudy,
          graduationYear: draft.graduationYear,
          yearTerm: draft.yearTerm,
          preferredDomain: draft.preferredDomain,
          experienceLevel: draft.experienceLevel,
          weeklyHours: draft.weeklyHours,
          learningStyle: draft.learningStyle,
          learningGoal: draft.learningGoal,
          placementPriorities: [...draft.placementPriorities],
          onboardingCompleted: true
        },
        interests: [...draft.interests],
        skills: { ...draft.skills },
        targetCareerId: draft.targetCareerId
      });
      showToast('Exploring in Unsaved Demo Mode (changes are not persisted).');
      navigate('dashboard');
    });
  }

  function captureCurrentStepInputs() {
    if (step === 0) {
      draft.fullName = container.querySelector('#onbName')?.value.trim() ?? draft.fullName;
      draft.email = container.querySelector('#onbEmail')?.value.trim() ?? draft.email;
      draft.phone = container.querySelector('#onbPhone')?.value.trim() ?? draft.phone;
      draft.institution = container.querySelector('#onbInstitution')?.value.trim() ?? draft.institution;
    } else if (step === 1) {
      draft.education = container.querySelector('#onbDegree')?.value ?? draft.education;
      draft.fieldStudy = container.querySelector('#onbBranch')?.value ?? draft.fieldStudy;
      draft.graduationYear = container.querySelector('#onbGradYear')?.value ?? draft.graduationYear;
      draft.yearTerm = container.querySelector('#onbYearTerm')?.value.trim() ?? draft.yearTerm;
    } else if (step === 2) {
      draft.preferredDomain = container.querySelector('#onbDomain')?.value ?? draft.preferredDomain;
      draft.targetCareerId = container.querySelector('#onbTargetRole')?.value ?? draft.targetCareerId;
    } else if (step === 3) {
      draft.experienceLevel = container.querySelector('#onbExp')?.value ?? draft.experienceLevel;
    } else if (step === 4) {
      draft.weeklyHours = Number(container.querySelector('#onbHours')?.value) || draft.weeklyHours || 6;
      draft.learningStyle = container.querySelector('#onbLearnStyle')?.value ?? draft.learningStyle;
      draft.learningGoal = container.querySelector('#onbGoal')?.value.trim() ?? draft.learningGoal;
    }
  }

  function captureAndValidateStep() {
    const errEl = container.querySelector('#onboardingError');
    captureCurrentStepInputs();

    if (step === 0) {
      if (!draft.fullName || draft.fullName.length < 2) {
        errEl.textContent = 'Please enter your full name (at least 2 characters).';
        container.querySelector('#onbName').focus();
        return false;
      }
      if (!draft.email || !EMAIL_RE.test(draft.email)) {
        errEl.textContent = 'Please enter a valid email address.';
        container.querySelector('#onbEmail').focus();
        return false;
      }
      if (!draft.phone || !isValidPhone(draft.phone)) {
        errEl.textContent = 'Please enter a valid phone number (7–15 digits).';
        container.querySelector('#onbPhone').focus();
        return false;
      }
      if (!draft.institution || draft.institution.length < 2) {
        errEl.textContent = 'Please enter your college or institution name.';
        container.querySelector('#onbInstitution').focus();
        return false;
      }
    }

    if (step === 1) {
      if (!draft.education || !draft.fieldStudy || !draft.graduationYear) {
        errEl.textContent = 'Please select your degree, branch/field of study, and graduation year.';
        return false;
      }
    }

    if (step === 2) {
      if (draft.interests.length === 0) {
        errEl.textContent = 'Please select at least 1 career interest to continue.';
        return false;
      }
    }

    if (step === 3) {
      if (!draft.experienceLevel) {
        errEl.textContent = 'Please choose your overall experience level.';
        return false;
      }
      if (Object.keys(draft.skills).length < 2) {
        errEl.textContent = 'Please select at least 2 current skills.';
        return false;
      }
    }

    if (step === 4) {
      if (!draft.learningGoal || draft.learningGoal.length < 5) {
        errEl.textContent = 'Please enter your primary learning goal (at least 5 characters).';
        container.querySelector('#onbGoal').focus();
        return false;
      }
      if (draft.placementPriorities.length === 0) {
        errEl.textContent = 'Please choose at least 1 placement-preparation priority.';
        return false;
      }
    }

    errEl.textContent = '';
    return true;
  }

  async function submitOnboarding() {
    isSaving = true;
    render();

    const profilePayload = {
      fullName: draft.fullName,
      email: draft.email,
      phone: draft.phone,
      institution: draft.institution,
      education: draft.education,
      fieldStudy: draft.fieldStudy,
      graduationYear: draft.graduationYear,
      yearTerm: draft.yearTerm || `Class of ${draft.graduationYear}`,
      preferredDomain: draft.preferredDomain,
      experienceLevel: draft.experienceLevel,
      weeklyHours: draft.weeklyHours,
      learningStyle: draft.learningStyle,
      learningGoal: draft.learningGoal,
      placementPriorities: draft.placementPriorities,
      onboardingCompleted: true
    };

    const assessmentPayload = {
      education: draft.education,
      fieldStudy: draft.fieldStudy,
      preferredDomain: draft.preferredDomain,
      interests: draft.interests,
      skills: draft.skills,
      workStyle: store.getState().workStyle,
      weeklyHours: draft.weeklyHours,
      learningStyle: draft.learningStyle,
      completed: true
    };

    try {
      const [accRes, assessRes, targetRes] = await Promise.all([
        PathPilotAPI.saveMyAccount(profilePayload),
        PathPilotAPI.saveAssessment(assessmentPayload),
        PathPilotAPI.updateTargetCareer({ targetCareerId: draft.targetCareerId })
      ]);

      if (!accRes?.persisted || !assessRes?.persisted || !targetRes?.persisted) {
        submissionOutcome = {
          saved: false,
          reason:
            accRes?.message ||
            assessRes?.message ||
            'MongoDB is currently unavailable, so your onboarding profile could not be saved.'
        };
      } else {
        store.hydrateFromServer({
          profile: accRes.data || profilePayload,
          interests: [...draft.interests],
          skills: { ...draft.skills },
          targetCareerId: draft.targetCareerId,
          assessmentCompleted: true
        });
        submissionOutcome = { saved: true };
        showToast('Onboarding saved to MongoDB!');
      }
    } catch (err) {
      submissionOutcome = {
        saved: false,
        reason: err.message || 'Server validation or connection error prevented saving.'
      };
    } finally {
      isSaving = false;
      render();
    }
  }

  function bindEvents() {
    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    if (step === 3) {
      mountSkillSelector(container.querySelector('#onbSkillMount'), {
        idSuffix: 'onboarding',
        getSkills: () => draft.skills,
        setSkill: (id, level) => {
          if (level === null || level === undefined) {
            delete draft.skills[id];
          } else {
            draft.skills[id] = Math.max(5, Math.min(100, Number(level)));
          }
        }
      });
    }

    container.querySelectorAll('[data-onb-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.onbStep);
        if (target < step) {
          captureCurrentStepInputs();
          step = target;
          render();
        } else if (captureAndValidateStep()) {
          step = target;
          render();
        }
      });
    });

    container.querySelectorAll('[data-onb-interest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        captureCurrentStepInputs();
        const id = btn.dataset.onbInterest;
        const idx = draft.interests.indexOf(id);
        if (idx >= 0) {
          draft.interests.splice(idx, 1);
        } else if (draft.interests.length < 4) {
          draft.interests.push(id);
        } else {
          container.querySelector('#onboardingError').textContent = 'Select up to 4 career interests.';
          return;
        }
        render();
      });
    });

    container.querySelectorAll('[data-onb-priority]').forEach((btn) => {
      btn.addEventListener('click', () => {
        captureCurrentStepInputs();
        const val = btn.dataset.onbPriority;
        const idx = draft.placementPriorities.indexOf(val);
        if (idx >= 0) {
          draft.placementPriorities.splice(idx, 1);
        } else {
          draft.placementPriorities.push(val);
        }
        render();
      });
    });

    container.querySelector('#onbBackBtn')?.addEventListener('click', () => {
      captureCurrentStepInputs();
      step = Math.max(0, step - 1);
      render();
    });

    container.querySelector('#onbNextBtn')?.addEventListener('click', () => {
      if (!captureAndValidateStep()) return;
      step = Math.min(ONBOARDING_STEPS.length - 1, step + 1);
      render();
    });

    container.querySelector('#onboardingForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!captureAndValidateStep()) return;
      submitOnboarding();
    });
  }

  render();
}
