/* Interview Preparation Entry Point & Practice Studio */

import { PathPilotAPI } from '../api.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

export async function renderInterviewPrepView(container, navigate) {
  const res = await PathPilotAPI.getInterviewPrep();
  const state = store.getState();

  const dbConnected = Boolean(res?.dbConnected);
  const targetCareerTitle = res?.targetCareerTitle || 'Software Developer';
  const topics = res?.topics || [
    { id: 'dsa-arrays', category: 'Technical · DSA', title: 'Arrays, Hash Maps & Two-Pointer Patterns', prompt: 'Explain time/space trade-offs of hash tables vs balanced trees.' },
    { id: 'rest-apis', category: 'Technical · Backend', title: 'RESTful API Design, HTTP Status Codes & Auth', prompt: 'Walk through how you validate requests and protect role-based routes.' },
    { id: 'sql-queries', category: 'Technical · Data', title: 'Data Modeling & Query Optimization', prompt: 'How do you diagnose and optimize a slow MongoDB or SQL query?' },
    { id: 'star-project', category: 'Behavioral · STAR', title: 'Project Ownership & Debugging Walkthrough', prompt: 'Describe a tough bug you solved in PathPilot or a college project using STAR.' }
  ];

  let prep =
    dbConnected && res?.prep
      ? { ...res.prep, completedTopics: [...(res.prep.completedTopics || [])] }
      : { ...(state.interviewPrep || { completedTopics: [], confidenceRating: 3, mockNotes: '' }) };

  function syncDraftInputsFromDom() {
    const confEl = container.querySelector('#prepConfidence');
    const notesEl = container.querySelector('#prepNotes');
    if (confEl) prep.confidenceRating = Number(confEl.value) || 3;
    if (notesEl) prep.mockNotes = notesEl.value;
  }

  function render() {
    const completedSet = new Set(prep.completedTopics || []);
    const pct = topics.length ? Math.round((completedSet.size / topics.length) * 100) : 0;

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">INTERVIEW PREPARATION STUDIO</span>
            <h1>Prep for ${esc(targetCareerTitle)}</h1>
            <p class="muted" style="margin:6px 0 0">
              ${dbConnected
                ? 'Practice role-specific prompts and save your readiness progress to MongoDB.'
                : 'MongoDB offline — showing demo/session interview prep prompts (real DB saving requires MongoDB).'}
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="dashboard">← Back to Dashboard</button>
            <button type="button" class="btn btn-light btn-sm" data-go="skill-gap">Review Skill Gaps</button>
          </div>
        </div>

        <div class="card" style="margin-bottom:22px">
          <div class="row-between" style="margin-bottom:8px">
            <strong>Checklist Progress: ${completedSet.size} / ${topics.length} topics (${pct}%)</strong>
            <span class="pill ${dbConnected ? 'pill-mint' : 'pill-amber'}">
              ${dbConnected ? 'MongoDB Sync Ready' : 'Demo Mode (MongoDB Offline)'}
            </span>
          </div>
          <div class="bar bar-mint"><span style="width:${pct}%"></span></div>
        </div>

        <div class="grid-2" style="align-items:start">
          <section class="card stack-sm">
            <h3>Role Practice Topics &amp; Mock Prompts</h3>
            ${topics.map((t) => {
              const checked = completedSet.has(t.id);
              return `
                <label class="milestone-item ${checked ? 'completed' : ''}">
                  <input type="checkbox" class="milestone-check" data-prep-topic="${esc(t.id)}" ${checked ? 'checked' : ''}>
                  <div style="flex:1">
                    <div class="row-between" style="margin-bottom:4px">
                      <strong>${esc(t.title)}</strong>
                      <span class="pill pill-neutral">${esc(t.category)}</span>
                    </div>
                    <p class="muted" style="font-size:.86rem;margin:0">
                      <strong>Mock Prompt:</strong> ${esc(t.prompt)}
                    </p>
                  </div>
                </label>
              `;
            }).join('')}
          </section>

          <form id="prepNotesForm" class="card stack-md">
            <h3>Self-Evaluation &amp; STAR Notes</h3>
            <div class="field">
              <label for="prepConfidence">Current Interview Confidence (1 = Low, 5 = Ready)</label>
              <select id="prepConfidence" class="select">
                ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${Number(prep.confidenceRating || 3) === n ? 'selected' : ''}>${n} / 5</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="prepNotes">Mock Answer Outline / Key Talking Points</label>
              <textarea id="prepNotes" class="textarea" rows="6" placeholder="Draft your STAR story or technical explanation...">${esc(prep.mockNotes || '')}</textarea>
            </div>
            <p class="form-error" id="prepError" role="alert" style="margin:0"></p>
            <div class="row-between">
              <small class="muted">${prep.lastPracticedAt ? `Last saved: ${new Date(prep.lastPracticedAt).toLocaleString()}` : 'Not saved to DB yet'}</small>
              <button type="submit" class="btn btn-primary btn-sm">Save Prep Progress</button>
            </div>
          </form>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    container.querySelectorAll('[data-prep-topic]').forEach((cb) => {
      cb.addEventListener('change', () => {
        syncDraftInputsFromDom();
        if (cb.checked) completedSet.add(cb.dataset.prepTopic);
        else completedSet.delete(cb.dataset.prepTopic);
        prep = {
          ...prep,
          completedTopics: [...completedSet]
        };
        store.setState({ interviewPrep: prep });
        render();
      });
    });

    container.querySelector('#prepNotesForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#prepError');
      const payload = {
        completedTopics: [...completedSet],
        confidenceRating: Number(container.querySelector('#prepConfidence').value) || 3,
        mockNotes: container.querySelector('#prepNotes').value.trim()
      };
      try {
        const saveRes = await PathPilotAPI.saveInterviewPrep(payload);
        if (!saveRes?.persisted) {
          err.textContent = saveRes?.message || 'MongoDB unavailable — changes were not persisted to the database.';
          showToast('Not saved — MongoDB unavailable.');
          return;
        }
        prep = { ...(saveRes.prep || payload), lastPracticedAt: saveRes.prep?.lastPracticedAt || new Date().toISOString() };
        store.setState({ interviewPrep: prep });
        err.textContent = '';
        showToast('Interview preparation progress saved to MongoDB!');
        render();
      } catch (apiErr) {
        err.textContent = apiErr.message || 'MongoDB unavailable — changes were not persisted to the database.';
        showToast('Not saved — MongoDB unavailable.');
      }
    });
  }

  render();
}
