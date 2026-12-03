/* Side-by-Side Career Comparison View */

import { PathPilotAPI } from '../api.js';
import { renderSkillRadar } from '../components/charts.js';
import { CAREER_CATALOG } from '../data/careers.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

const SERIES_COLORS = [
  { color: '#5b55e7', fill: 'rgba(91, 85, 231, 0.16)' },
  { color: '#16a34a', fill: 'rgba(22, 163, 74, 0.14)' },
  { color: '#d97706', fill: 'rgba(217, 119, 6, 0.14)' }
];

export async function renderCompareView(container, navigate) {
  async function render() {
    const state = store.getState();
    const { recommendations } = await PathPilotAPI.fetchRecommendations(state);
    const recMap = new Map(recommendations.map((r) => [r.career.id, r]));

    let selectedItems = state.compareCareerIds
      .map((id) => recMap.get(id))
      .filter(Boolean)
      .slice(0, 3);

    if (selectedItems.length < 2) {
      selectedItems = recommendations.slice(0, 3);
    }

    // Build shared radar axes across top skills of selected careers
    const axisSkillIds = [];
    const axisLabels = [];
    for (const item of selectedItems) {
      for (const req of item.career.requiredSkills) {
        if (!axisSkillIds.includes(req.skillId) && axisSkillIds.length < 6) {
          axisSkillIds.push(req.skillId);
          axisLabels.push(req.name.replace(/\s*\(.*?\)/g, ''));
        }
      }
    }

    const radarSeries = [
      {
        name: 'Your Current Skills',
        values: axisSkillIds.map((id) => Number(state.skills?.[id] || 0)),
        color: '#0ea5e9',
        fill: 'rgba(14, 165, 233, 0.22)'
      },
      ...selectedItems.map((item, idx) => ({
        name: item.career.title,
        values: axisSkillIds.map((id) => item.career.requiredSkills.find((r) => r.skillId === id)?.targetLevel || 35),
        color: SERIES_COLORS[idx % SERIES_COLORS.length].color,
        fill: SERIES_COLORS[idx % SERIES_COLORS.length].fill,
        dashed: true
      }))
    ];

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">CAREER COMPARISON MATRIX</span>
            <h1>Compare Career Paths Side by Side</h1>
            <p class="muted" style="margin:6px 0 0">Select 2 to 3 tracks to compare demo match scores, skill benchmarks, and ramp-up effort.</p>
          </div>
          <button type="button" class="btn btn-light btn-sm" data-go="recommendations">← Back to All Careers</button>
        </div>

        <div class="card card-compact" style="margin-bottom:22px">
          <strong style="display:block;margin-bottom:10px;font-size:.9rem">Choose 2–3 Careers to Compare (${selectedItems.length}/3 active):</strong>
          <div class="choices">
            ${CAREER_CATALOG.map((c) => {
              const active = state.compareCareerIds.includes(c.id);
              return `
                <button type="button" class="choice ${active ? 'selected' : ''}" data-pick-compare="${esc(c.id)}">
                  ${c.icon} ${esc(c.title)}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:22px;align-items:center">
          <div class="card">
            <h3 style="margin-bottom:6px">Skill Benchmark Overlay</h3>
            <p class="muted" style="font-size:.86rem;margin-bottom:8px">Solid blue shows your current proficiency; dashed polygons show each role's target requirement.</p>
            ${renderSkillRadar(axisLabels, radarSeries, 350)}
          </div>
          <div class="card stack-md">
            <h3>Decision Helper (Demo Summary)</h3>
            ${selectedItems.map((item) => `
              <div style="padding:14px;border-radius:14px;background:var(--paper);border:1px solid var(--line)">
                <div class="row-between">
                  <strong>${item.career.icon} ${esc(item.career.title)}</strong>
                  <span class="pill pill-brand">${item.matchScore}% Demo Match</span>
                </div>
                <p class="muted" style="font-size:.85rem;margin:6px 0 10px">
                  ${item.gapSummary.masteredCount} mastered · ${item.gapSummary.missingCount} missing core skills · ~${item.estimatedWeeks} weeks ramp-up
                </p>
                <div class="row-wrap">
                  <button type="button" class="btn btn-primary btn-sm" data-choose-target="${esc(item.career.id)}">Set Target &amp; Roadmap</button>
                  <button type="button" class="btn btn-light btn-sm" data-choose-gap="${esc(item.career.id)}">View Skill Gaps</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="compare-table-wrap">
          <table class="compare-table">
            <thead>
              <tr>
                <th>Attribute</th>
                ${selectedItems.map((item) => `<td><strong style="font-size:1.02rem">${item.career.icon} ${esc(item.career.title)}</strong></td>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Demo Match Score</th>
                ${selectedItems.map((item) => `<td><strong style="color:var(--brand);font-size:1.15rem">${item.matchScore}%</strong> <span class="pill pill-neutral">${esc(item.readinessTier)}</span></td>`).join('')}
              </tr>
              <tr>
                <th>Skills vs. Interests Fit</th>
                ${selectedItems.map((item) => `<td>Skills: <strong>${item.breakdown.skillScore}%</strong> · Interests: <strong>${item.breakdown.interestScore}%</strong> · Style: <strong>${item.breakdown.workStyleScore}%</strong></td>`).join('')}
              </tr>
              <tr>
                <th>Estimated Ramp-Up</th>
                ${selectedItems.map((item) => `<td><strong>~${item.estimatedWeeks} weeks</strong> (${item.estimatedMissingHours}h gap at ${state.profile.weeklyHours || 6}h/wk)</td>`).join('')}
              </tr>
              <tr>
                <th>Illustrative Outlook</th>
                ${selectedItems.map((item) => `<td>${esc(item.career.illustrativeOutlook)}</td>`).join('')}
              </tr>
              <tr>
                <th>Core Required Skills</th>
                ${selectedItems.map((item) => `
                  <td>
                    <div class="row-wrap">
                      ${item.career.requiredSkills.map((s) => {
                        const mine = Number(state.skills?.[s.skillId] || 0);
                        const ok = mine >= s.targetLevel;
                        return `<span class="pill ${ok ? 'pill-mint' : 'pill-neutral'}">${ok ? '✓ ' : ''}${esc(s.name)} (${mine}/${s.targetLevel}%)</span>`;
                      }).join('')}
                    </div>
                  </td>
                `).join('')}
              </tr>
              <tr>
                <th>Day-to-Day Focus</th>
                ${selectedItems.map((item) => `
                  <td>
                    <ul style="margin:0;padding-left:16px;font-size:.86rem" class="muted">
                      ${item.career.responsibilities.map((r) => `<li>${esc(r)}</li>`).join('')}
                    </ul>
                  </td>
                `).join('')}
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    `;

    container.querySelector('[data-go="recommendations"]')?.addEventListener('click', () => navigate('recommendations'));

    container.querySelectorAll('[data-pick-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = store.toggleCompareCareer(btn.dataset.pickCompare);
        if (!ok) {
          showToast('Select at least 2 careers to compare.');
          return;
        }
        render();
      });
    });

    container.querySelectorAll('[data-choose-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setTargetCareer(btn.dataset.chooseTarget);
        showToast('Target career updated.');
        navigate('roadmap');
      });
    });

    container.querySelectorAll('[data-choose-gap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setTargetCareer(btn.dataset.chooseGap);
        navigate('skill-gap');
      });
    });
  }

  await render();
}
