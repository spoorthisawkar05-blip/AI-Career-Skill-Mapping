/* Student Progress Dashboard & Report Export View */

import { PathPilotAPI } from '../api.js';
import { renderCategoryMasteryBars, renderScoreRing, renderStudyActivityChart } from '../components/charts.js';
import { openModal } from '../components/modal.js';
import { SKILL_CATALOG } from '../data/skills.js';
import { getSkillName } from '../engine.js';
import { store } from '../store.js';
import { downloadJson, esc, showToast } from '../utils.js';

export async function renderProgressView(container, navigate) {
  async function render() {
    const state = store.getState();
    const [{ recommendations }, { roadmap }, { analysis }] = await Promise.all([
      PathPilotAPI.fetchRecommendations(state),
      PathPilotAPI.fetchRoadmap(state, state.targetCareerId),
      PathPilotAPI.fetchSkillGap(state, state.targetCareerId)
    ]);

    const targetRec = recommendations.find((r) => r.career.id === state.targetCareerId) || recommendations[0];
    const totalHoursLogged = (state.studyLogs || []).reduce((sum, l) => sum + (Number(l.hours) || 0), 0);
    const activeSkillsCount = Object.keys(state.skills || {}).length;
    const masteredCount = analysis.mastered.length;

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">STUDENT PROGRESS DASHBOARD</span>
            <h1>Learning Momentum &amp; Career Readiness</h1>
            <p class="muted" style="margin:6px 0 0">
              Tracking progress for <strong>${esc(state.profile.fullName || 'Student Explorer')}</strong> targeting <strong>${esc(roadmap.career.title)}</strong>.
            </p>
          </div>
          <div class="row-wrap no-print">
            <button type="button" class="btn btn-primary btn-sm" id="logSessionBtn">+ Log Study Session</button>
            <a href="http://127.0.0.1:3000/" target="_blank" rel="noopener noreferrer" class="btn btn-mint btn-sm">Open Data Visualization ↗</a>
            <button type="button" class="btn btn-light btn-sm" id="printReportBtn">Print / Save PDF</button>
            <button type="button" class="btn btn-light btn-sm" id="exportReportJsonBtn">Export JSON Report</button>
          </div>
        </div>

        <div class="grid-4" style="margin-bottom:22px">
          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Target Career Match (Demo)</span>
            <div class="row-between">
              <span class="kpi-value" style="color:var(--brand)">${targetRec.matchScore}%</span>
              ${renderScoreRing(targetRec.matchScore, 54)}
            </div>
            <small class="muted">${esc(targetRec.readinessTier)}</small>
          </div>

          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Roadmap Milestones</span>
            <span class="kpi-value">${roadmap.completedCount}/${roadmap.totalMilestones}</span>
            <div class="bar bar-mint"><span style="width:${roadmap.completionPct}%"></span></div>
            <small class="muted">${roadmap.completionPct}% completed</small>
          </div>

          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Skills Mastered / Tracked</span>
            <span class="kpi-value">${masteredCount} <span class="muted" style="font-size:1.1rem;font-weight:600">/ ${activeSkillsCount}</span></span>
            <small class="muted">${analysis.missing.length} critical gaps remaining</small>
          </div>

          <div class="card kpi-card">
            <span class="muted" style="font-size:.84rem;font-weight:700">Study Hours Logged</span>
            <span class="kpi-value">${totalHoursLogged.toFixed(1)}h</span>
            <small class="muted">${(state.studyLogs || []).length} recorded sessions</small>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:22px">
          <section class="card">
            <div class="row-between" style="margin-bottom:10px">
              <h3>Recent Study Activity</h3>
              <span class="pill pill-brand">Hours per Session</span>
            </div>
            ${renderStudyActivityChart(state.studyLogs)}
          </section>

          <section class="card">
            <div class="row-between" style="margin-bottom:12px">
              <h3>Skill Mastery by Category</h3>
              <button type="button" class="btn btn-ghost btn-sm no-print" data-go="skill-gap">View Gap Radar →</button>
            </div>
            ${renderCategoryMasteryBars(state.skills || {}, SKILL_CATALOG)}
          </section>
        </div>

        <div class="grid-2">
          <section class="card">
            <div class="row-between" style="margin-bottom:12px">
              <h3>Study Session History</h3>
              <button type="button" class="btn btn-light btn-sm no-print" id="logSessionBtn2">+ Add Entry</button>
            </div>
            ${(state.studyLogs || []).length ? `
              <div>
                ${state.studyLogs.slice(0, 8).map((log) => `
                  <div class="activity-item">
                    <div>
                      <strong style="display:block;font-size:.92rem">${esc(log.topic)}</strong>
                      <small class="muted">${esc(log.date)}${log.skillId ? ` · Boosted ${esc(getSkillName(log.skillId))}` : ''}</small>
                    </div>
                    <span class="pill pill-mint">+${Number(log.hours).toFixed(1)}h</span>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="empty-state">No study sessions logged yet. Click "+ Log Study Session" to record your progress.</div>
            `}
          </section>

          <section class="card stack-md">
            <div class="row-between">
              <h3>Next Recommended Actions</h3>
              <span class="pill pill-neutral">Demo Insights</span>
            </div>
            <div class="stack-sm">
              <div style="padding:13px;border-radius:14px;background:var(--paper)">
                <strong>1. Close top priority skill gap</strong>
                <p class="muted" style="font-size:.86rem;margin:4px 0 0">
                  ${analysis.topPriorityGaps[0]
                    ? `Focus on <strong>${esc(analysis.topPriorityGaps[0].name)}</strong> (currently ${analysis.topPriorityGaps[0].current}% vs ${analysis.topPriorityGaps[0].targetLevel}% target).`
                    : 'All target skills meet benchmarks—focus on capstone projects!'}
                </p>
              </div>
              <div style="padding:13px;border-radius:14px;background:var(--paper)">
                <strong>2. Continue roadmap milestones</strong>
                <p class="muted" style="font-size:.86rem;margin:4px 0 0">
                  ${roadmap.completedCount < roadmap.totalMilestones
                    ? `${roadmap.totalMilestones - roadmap.completedCount} milestones remaining on your ${esc(roadmap.career.title)} track.`
                    : 'All milestones completed! Export your summary report or explore a secondary career comparison.'}
                </p>
              </div>
            </div>
            <div class="row-wrap no-print">
              <button type="button" class="btn btn-primary btn-sm" data-go="roadmap">Go to Roadmap</button>
              <button type="button" class="btn btn-light btn-sm" data-go="compare">Compare Careers</button>
            </div>
          </section>
        </div>
      </section>
    `;

    const openLogModal = () => {
      openModal({
        title: 'Log a Study Session',
        bodyHtml: `
          <form id="studyLogForm" class="stack-md" novalidate>
            <div class="field">
              <label for="logTopic">What did you practice or build? <span aria-hidden="true">*</span></label>
              <input id="logTopic" class="input" type="text" required placeholder="e.g., Built responsive dashboard grid & unit tests">
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="logHours">Hours Spent</label>
                <input id="logHours" class="input" type="number" min="0.5" max="16" step="0.5" value="1.5">
              </div>
              <div class="field">
                <label for="logDate">Date</label>
                <input id="logDate" class="input" type="date" value="${new Date().toISOString().slice(0, 10)}">
              </div>
            </div>
            <div class="field">
              <label for="logSkill">Linked Skill (optional, adds +3% per hour)</label>
              <select id="logSkill" class="select">
                <option value="">None / General practice</option>
                ${SKILL_CATALOG.map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}
              </select>
            </div>
            <p class="form-error" id="logFormError" role="alert"></p>
            <div class="row-between">
              <span></span>
              <button type="submit" class="btn btn-primary">Save Study Log</button>
            </div>
          </form>
        `,
        onMount: (bodyEl, close) => {
          bodyEl.querySelector('#studyLogForm')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const topic = bodyEl.querySelector('#logTopic').value.trim();
            const hours = Number(bodyEl.querySelector('#logHours').value);
            const date = bodyEl.querySelector('#logDate').value;
            const skillId = bodyEl.querySelector('#logSkill').value;
            const err = bodyEl.querySelector('#logFormError');

            if (!topic || topic.length < 3) {
              err.textContent = 'Please describe what you studied (at least 3 characters).';
              return;
            }
            if (!hours || hours <= 0) {
              err.textContent = 'Please enter valid study hours (> 0).';
              return;
            }

            store.addStudyLog({ topic, hours, date, skillId });
            await PathPilotAPI.addStudyLog({ topic, hours, date, skillId });
            close();
            showToast('Study session logged!');
            render();
          });
        }
      });
    };

    container.querySelector('#logSessionBtn')?.addEventListener('click', openLogModal);
    container.querySelector('#logSessionBtn2')?.addEventListener('click', openLogModal);

    container.querySelector('#printReportBtn')?.addEventListener('click', () => {
      window.print();
    });

    container.querySelector('#exportReportJsonBtn')?.addEventListener('click', () => {
      downloadJson('pathpilot-career-report.json', {
        generatedAt: new Date().toISOString(),
        scoringMode: 'local-demo-engine',
        student: state.profile,
        targetCareer: roadmap.career.title,
        demoMatchScore: targetRec.matchScore,
        skillGapSummary: {
          mastered: analysis.mastered.map((s) => s.name),
          strengthen: analysis.strengthen.map((s) => s.name),
          missing: analysis.missing.map((s) => s.name)
        },
        roadmapCompletionPct: roadmap.completionPct,
        studyLogs: state.studyLogs
      });
      showToast('Exported PathPilot Career Report (JSON).');
    });

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });
  }

  await render();
}
