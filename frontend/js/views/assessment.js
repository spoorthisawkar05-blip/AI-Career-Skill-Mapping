/* Multi-Step Career Assessment Questionnaire & Skills/Interests Selection */

import { PathPilotAPI } from '../api.js';
import { mountSkillSelector } from '../components/skillSelector.js';
import {
  EDUCATION_LEVELS,
  LEARNING_STYLES,
  PREFERRED_DOMAINS,
  STUDY_FIELDS,
  WEEKLY_HOUR_OPTIONS,
  WORK_STYLE_QUESTIONS
} from '../data/questions.js';
import { DEMO_PERSONAS, INTEREST_CATALOG } from '../data/skills.js';
import { getInterestLabel, getSkillName } from '../engine.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

const STEPS = [
  { title: 'Academic Context', subtitle: 'Education & direction' },
  { title: 'Interests & Domains', subtitle: 'Choose up to 4' },
  { title: 'Work Style', subtitle: '5 cognitive prompts' },
  { title: 'Skills & Proficiency', subtitle: 'Rate what you know' },
  { title: 'Pace & Review', subtitle: 'Weekly time & launch' }
];

export function renderAssessmentView(container, navigate) {
  let step = Math.max(0, Math.min(STEPS.length - 1, store.getState().assessmentStep || 0));

  function render() {
    const state = store.getState();
    const p = state.profile;
    const selectedInterests = new Set(state.interests || []);
    const selectedSkillsCount = Object.keys(state.skills || {}).length;

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">CAREER ASSESSMENT WIZARD</span>
            <h1>Map Your Strengths, Interests &amp; Skills</h1>
            <p class="muted" style="margin:6px 0 0">Complete all 5 steps to generate transparent local demo career recommendations and skill-gap analysis.</p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-mint btn-sm" id="quickFillAssessmentBtn">✦ Fill with Demo Student</button>
          </div>
        </div>

        <div class="assessment-shell">
          <aside class="assessment-sidebar card">
            <div class="row-between" style="margin-bottom:8px">
              <strong>Step ${step + 1} of ${STEPS.length}</strong>
              <span class="pill pill-brand">${Math.round(((step + 1) / STEPS.length) * 100)}%</span>
            </div>
            <div class="bar"><span style="width:${((step + 1) / STEPS.length) * 100}%"></span></div>

            <div class="stepper-list" role="tablist" aria-label="Assessment steps">
              ${STEPS.map((s, idx) => `
                <button type="button" class="stepper-item ${idx === step ? 'active' : idx < step ? 'done' : ''}" data-jump-step="${idx}">
                  <span class="stepper-dot">${idx < step ? '✓' : idx + 1}</span>
                  <div>
                    <strong style="display:block;font-size:.9rem">${esc(s.title)}</strong>
                    <small class="muted">${esc(s.subtitle)}</small>
                  </div>
                </button>
              `).join('')}
            </div>

            <div style="margin-top:18px;padding:14px;border-radius:14px;background:var(--paper);font-size:.83rem" class="muted">
              <strong style="color:var(--ink);display:block;margin-bottom:4px">Transparent Demo Notice</strong>
              Answers are saved locally in your browser and scored by PathPilot's deterministic local demo engine until Member 3's AI model is connected.
            </div>
          </aside>

          <div class="card">
            <form id="wizardForm" novalidate>
              ${renderStepBody(step, state, p, selectedInterests, selectedSkillsCount)}

              <p class="form-error" id="wizardError" role="alert" style="margin-top:14px"></p>

              <div class="row-between" style="margin-top:18px;padding-top:16px;border-top:1px solid var(--line)">
                <button type="button" class="btn btn-light ${step === 0 ? 'hidden' : ''}" id="wizardBackBtn">← Previous</button>
                <div style="margin-left:auto" class="row-wrap">
                  ${step < STEPS.length - 1
                    ? `<button type="button" class="btn btn-primary" id="wizardNextBtn">Save &amp; Continue →</button>`
                    : `<button type="submit" class="btn btn-primary" id="wizardSubmitBtn">Generate Career Dashboard ✦</button>`}
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>
    `;

    bindStepEvents();
  }

  function renderStepBody(activeStep, state, p, selectedInterests, selectedSkillsCount) {
    if (activeStep === 0) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 1 · Academic Context</span>
            <h2 style="margin-top:10px">Tell us about your current studies</h2>
          </div>
          <div class="grid-2">
            <div class="field">
              <label for="wizName">Your Name <span aria-hidden="true">*</span></label>
              <input id="wizName" class="input" type="text" placeholder="e.g., Priya Verma" value="${esc(p.fullName)}">
            </div>
            <div class="field">
              <label for="wizEducation">Education Level <span aria-hidden="true">*</span></label>
              <select id="wizEducation" class="select">
                <option value="">Choose level</option>
                ${EDUCATION_LEVELS.map((l) => `<option value="${esc(l)}" ${p.education === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="wizField">Area of Study <span aria-hidden="true">*</span></label>
              <select id="wizField" class="select">
                <option value="">Choose area</option>
                ${STUDY_FIELDS.map((f) => `<option value="${esc(f)}" ${p.fieldStudy === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="wizDomain">Domain You Are Curious About</label>
              <select id="wizDomain" class="select">
                ${PREFERRED_DOMAINS.map((d) => `<option value="${esc(d)}" ${p.preferredDomain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
      `;
    }

    if (activeStep === 1) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 2 · Interests</span>
            <h2 style="margin-top:10px">What kinds of problems excite you?</h2>
            <p class="muted" style="margin:6px 0 0">Select between 1 and 4 interest areas (${selectedInterests.size}/4 selected).</p>
          </div>
          <div class="choices" id="interestPicker">
            ${INTEREST_CATALOG.map((item) => `
              <button type="button" class="choice ${selectedInterests.has(item.id) ? 'selected' : ''}"
                data-interest="${esc(item.id)}" aria-pressed="${selectedInterests.has(item.id)}">
                ${item.icon} ${esc(item.label)}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    if (activeStep === 2) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 3 · Work Style</span>
            <h2 style="margin-top:10px">How do you prefer to think and work?</h2>
            <p class="muted" style="margin:6px 0 0">Rate each statement from 1 (Strongly Disagree) to 5 (Strongly Agree).</p>
          </div>
          <div class="stack-sm">
            ${WORK_STYLE_QUESTIONS.map((q, idx) => {
              const curr = Number(state.workStyle?.[q.key] || 3);
              return `
                <div class="likert-card">
                  <strong style="font-size:.94rem">${idx + 1}. ${esc(q.prompt)}</strong>
                  <div class="row-between muted" style="font-size:.76rem;margin-top:4px">
                    <span>1 = ${esc(q.lowLabel)}</span>
                    <span>5 = ${esc(q.highLabel)}</span>
                  </div>
                  <div class="likert-scale" role="radiogroup" aria-label="${esc(q.prompt)}">
                    ${[1, 2, 3, 4, 5].map((n) => `
                      <button type="button" class="likert-btn ${curr === n ? 'selected' : ''}"
                        data-workstyle="${esc(q.key)}" data-val="${n}" aria-checked="${curr === n}">
                        ${n}
                      </button>
                    `).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    if (activeStep === 3) {
      return `
        <div class="stack-md">
          <div>
            <span class="eyebrow">Step 4 · Skills &amp; Proficiency</span>
            <h2 style="margin-top:10px">Select skills you have or are learning</h2>
            <p class="muted" style="margin:6px 0 0">Pick at least 2 skills and tune your proficiency sliders. You can also add custom skills.</p>
          </div>
          <div id="assessmentSkillMount"></div>
        </div>
      `;
    }

    const interestList = (state.interests || []).map(getInterestLabel);
    const skillEntries = Object.entries(state.skills || {});

    return `
      <div class="stack-md">
        <div>
          <span class="eyebrow">Step 5 · Learning Pace &amp; Review</span>
          <h2 style="margin-top:10px">Set your schedule &amp; verify inputs</h2>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="wizHours">Weekly Time Commitment</label>
            <select id="wizHours" class="select">
              ${WEEKLY_HOUR_OPTIONS.map((opt) => `<option value="${opt.value}" ${Number(p.weeklyHours) === opt.value ? 'selected' : ''}>${esc(opt.label)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="wizLearnStyle">Preferred Learning Format</label>
            <select id="wizLearnStyle" class="select">
              ${LEARNING_STYLES.map((s) => `<option value="${esc(s)}" ${p.learningStyle === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="card card-compact" style="background:var(--paper)">
          <strong style="display:block;margin-bottom:10px">Assessment Summary</strong>
          <div class="grid-2" style="font-size:.88rem">
            <div><span class="muted">Student:</span> <strong>${esc(p.fullName || 'Not provided')}</strong></div>
            <div><span class="muted">Academic:</span> <strong>${esc(p.education)} · ${esc(p.fieldStudy)}</strong></div>
            <div><span class="muted">Interests (${interestList.length}):</span> ${esc(interestList.join(', ') || 'None')}</div>
            <div><span class="muted">Skills (${selectedSkillsCount}):</span> ${esc(skillEntries.slice(0, 5).map(([id, lvl]) => `${getSkillName(id)} (${lvl}%)`).join(', '))}${skillEntries.length > 5 ? ` +${skillEntries.length - 5} more` : ''}</div>
          </div>
        </div>
      </div>
    `;
  }

  function validateAndSaveStep() {
    const errEl = container.querySelector('#wizardError');
    const state = store.getState();

    if (step === 0) {
      const fullName = container.querySelector('#wizName').value.trim();
      const education = container.querySelector('#wizEducation').value;
      const fieldStudy = container.querySelector('#wizField').value;
      const preferredDomain = container.querySelector('#wizDomain').value;

      if (!fullName || fullName.length < 2) {
        errEl.textContent = 'Please enter your name to personalize your dashboard.';
        return false;
      }
      if (!education || !fieldStudy) {
        errEl.textContent = 'Please choose both your education level and area of study.';
        return false;
      }
      store.updateProfile({ fullName, education, fieldStudy, preferredDomain });
    }

    if (step === 1 && (state.interests || []).length === 0) {
      errEl.textContent = 'Please choose at least 1 interest area to continue.';
      return false;
    }

    if (step === 3 && Object.keys(state.skills || {}).length < 2) {
      errEl.textContent = 'Please select at least 2 skills (even beginner level) so skill-gap mapping works accurately.';
      return false;
    }

    if (step === 4) {
      const weeklyHours = Number(container.querySelector('#wizHours').value) || 6;
      const learningStyle = container.querySelector('#wizLearnStyle').value;
      store.updateProfile({ weeklyHours, learningStyle });
    }

    errEl.textContent = '';
    return true;
  }

  function bindStepEvents() {
    if (step === 3) {
      mountSkillSelector(container.querySelector('#assessmentSkillMount'), { idSuffix: 'wizard' });
    }

    container.querySelector('#quickFillAssessmentBtn')?.addEventListener('click', () => {
      const persona = store.loadDemoPersona(DEMO_PERSONAS[0].id);
      showToast(`Filled assessment with demo persona: ${persona.profile.fullName}`);
      step = 4;
      store.setState({ assessmentStep: 4 });
      render();
    });

    container.querySelectorAll('[data-jump-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.jumpStep);
        if (target <= step || validateAndSaveStep()) {
          step = target;
          store.setState({ assessmentStep: step });
          render();
        }
      });
    });

    container.querySelectorAll('[data-interest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = store.toggleInterest(btn.dataset.interest, 4);
        if (!ok) {
          container.querySelector('#wizardError').textContent = 'You can select up to 4 interest areas.';
          return;
        }
        render();
      });
    });

    container.querySelectorAll('[data-workstyle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.workstyle;
        const val = Number(btn.dataset.val);
        const curr = store.getState().workStyle;
        store.setState({ workStyle: { ...curr, [key]: val } });
        render();
      });
    });

    container.querySelector('#wizardBackBtn')?.addEventListener('click', () => {
      step = Math.max(0, step - 1);
      store.setState({ assessmentStep: step });
      render();
    });

    container.querySelector('#wizardNextBtn')?.addEventListener('click', () => {
      if (!validateAndSaveStep()) return;
      step = Math.min(STEPS.length - 1, step + 1);
      store.setState({ assessmentStep: step });
      render();
    });

    container.querySelector('#wizardForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateAndSaveStep()) return;

      const latest = store.getState();
      await PathPilotAPI.saveAssessment({
        education: latest.profile.education,
        fieldStudy: latest.profile.fieldStudy,
        preferredDomain: latest.profile.preferredDomain,
        interests: latest.interests,
        skills: latest.skills,
        workStyle: latest.workStyle,
        weeklyHours: latest.profile.weeklyHours,
        learningStyle: latest.profile.learningStyle,
        completed: true
      });

      const { mode, recommendations } = await PathPilotAPI.fetchRecommendations(store.getState());
      const topCareerId = recommendations[0]?.career?.id || 'fullstack-dev';
      const compareIds = recommendations.slice(0, 3).map((r) => r.career.id);
      store.setState({
        assessmentCompleted: true,
        targetCareerId: topCareerId,
        compareCareerIds: compareIds
      });
      await PathPilotAPI.updateTargetCareer({ targetCareerId: topCareerId, compareCareerIds: compareIds });
      showToast(
        mode === 'python-ai-engine'
          ? 'Python AI Engine career recommendations generated!'
          : 'Local demo career recommendations generated!'
      );
      navigate('recommendations');
    });
  }

  render();
}
