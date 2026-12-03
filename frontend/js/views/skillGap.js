/* Skill-Gap Analysis View with Radar Chart & Priority Simulation */

import { PathPilotAPI } from '../api.js';
import { renderSkillRadar } from '../components/charts.js';
import { CAREER_CATALOG } from '../data/careers.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

export async function renderSkillGapView(container, navigate) {
  async function render() {
    const state = store.getState();
    const { analysis } = await PathPilotAPI.fetchSkillGap(state, state.targetCareerId);
    const { career, currentMatch, projectedMatch, topPriorityGaps, mastered, strengthen, missing, radarAxes } = analysis;

    const radarHtml = renderSkillRadar(
      radarAxes.map((a) => a.label),
      [
        {
          name: 'Role Target Benchmark',
          values: radarAxes.map((a) => a.target),
          color: '#16a34a',
          fill: 'rgba(22, 163, 74, 0.14)',
          dashed: true
        },
        {
          name: 'Your Current Proficiency',
          values: radarAxes.map((a) => a.current),
          color: '#5b55e7',
          fill: 'rgba(91, 85, 231, 0.24)'
        }
      ],
      350
    );

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">SKILL-GAP ANALYSIS</span>
            <h1>Skill Readiness for ${career.icon} ${esc(career.title)}</h1>
            <p class="muted" style="margin:6px 0 0">Compare your current skills against target role benchmarks and test how closing gaps boosts your score.</p>
          </div>
          <div class="row-wrap">
            <label for="gapCareerSelect" class="sr-only">Select target career</label>
            <select id="gapCareerSelect" class="select" style="width:auto;min-width:240px">
              ${CAREER_CATALOG.map((c) => `<option value="${esc(c.id)}" ${c.id === career.id ? 'selected' : ''}>${c.icon} ${esc(c.title)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary btn-sm" data-go="roadmap">Build Roadmap →</button>
          </div>
        </div>

        <div class="grid-2" style="margin-bottom:22px;align-items:stretch">
          <div class="card">
            <h3 style="margin-bottom:8px">Competency Radar (Current vs. Benchmark)</h3>
            ${radarHtml}
          </div>

          <div class="card stack-md">
            <div>
              <span class="pill pill-brand">Priority Impact Simulation (Demo)</span>
              <h3 style="margin-top:10px">Current Match: ${currentMatch}% → Projected: ${projectedMatch}%</h3>
              <p class="muted" style="font-size:.9rem;margin:6px 0 0">
                ${topPriorityGaps.length
                  ? `Closing your top ${topPriorityGaps.length} skill gaps raises your local demo readiness score by +${Math.max(0, projectedMatch - currentMatch)} points.`
                  : 'All required skills for this track already meet or exceed the target benchmark!'}
              </p>
            </div>

            <div class="grid-3">
              <div class="card card-compact" style="background:var(--mint);border-color:transparent">
                <strong style="font-size:1.5rem;color:var(--mint-ink);display:block">${mastered.length}</strong>
                <small style="color:var(--mint-ink);font-weight:700">Mastered</small>
              </div>
              <div class="card card-compact" style="background:var(--amber-bg);border-color:transparent">
                <strong style="font-size:1.5rem;color:var(--amber-ink);display:block">${strengthen.length}</strong>
                <small style="color:var(--amber-ink);font-weight:700">Strengthen</small>
              </div>
              <div class="card card-compact" style="background:var(--rose-bg);border-color:transparent">
                <strong style="font-size:1.5rem;color:var(--rose-ink);display:block">${missing.length}</strong>
                <small style="color:var(--rose-ink);font-weight:700">Critical Gaps</small>
              </div>
            </div>

            ${topPriorityGaps.length ? `
              <div>
                <strong style="display:block;margin-bottom:8px;font-size:.9rem">Top Priority Focus Areas</strong>
                <div class="stack-sm">
                  ${topPriorityGaps.map((g, i) => `
                    <div class="row-between" style="padding:10px 12px;border-radius:12px;background:var(--paper)">
                      <span><strong>#${i + 1} ${esc(g.name)}</strong> <small class="muted">(${g.current}% / ${g.targetLevel}%)</small></span>
                      <button type="button" class="btn btn-light btn-sm" data-boost-skill="${esc(g.skillId)}" data-current="${g.current}">+10% Practice</button>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>

        <div class="grid-3">
          <section class="card stack-sm">
            <div class="row-between">
              <h3>Critical Missing</h3>
              <span class="pill pill-rose">${missing.length}</span>
            </div>
            ${missing.length ? missing.map((s) => renderGapItem(s, 'rose')).join('') : `<div class="empty-state">No critical missing skills.</div>`}
          </section>

          <section class="card stack-sm">
            <div class="row-between">
              <h3>Needs Strengthening</h3>
              <span class="pill pill-amber">${strengthen.length}</span>
            </div>
            ${strengthen.length ? strengthen.map((s) => renderGapItem(s, 'amber')).join('') : `<div class="empty-state">No skills in the developing band.</div>`}
          </section>

          <section class="card stack-sm">
            <div class="row-between">
              <h3>Mastered / At Target</h3>
              <span class="pill pill-mint">${mastered.length}</span>
            </div>
            ${mastered.length ? mastered.map((s) => renderGapItem(s, 'mint')).join('') : `<div class="empty-state">Complete milestones or update skills to unlock mastered badges.</div>`}
          </section>
        </div>
      </section>
    `;

    container.querySelector('#gapCareerSelect')?.addEventListener('change', async (e) => {
      store.setTargetCareer(e.target.value);
      await PathPilotAPI.updateTargetCareer({ targetCareerId: e.target.value });
      render();
    });

    container.querySelector('[data-go="roadmap"]')?.addEventListener('click', () => navigate('roadmap'));

    container.querySelectorAll('[data-boost-skill]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.boostSkill;
        const curr = Number(btn.dataset.current) || 0;
        store.setSkillLevel(id, Math.min(95, curr + 10));
        const st = store.getState();
        await PathPilotAPI.saveAssessment({
          education: st.profile.education,
          fieldStudy: st.profile.fieldStudy,
          interests: st.interests,
          skills: st.skills,
          workStyle: st.workStyle,
          weeklyHours: st.profile.weeklyHours,
          completed: st.assessmentCompleted
        });
        showToast('Logged +10% skill practice! Radar updated.');
        render();
      });
    });

    container.querySelectorAll('[data-gap-slider]').forEach((slider) => {
      slider.addEventListener('change', async () => {
        store.setSkillLevel(slider.dataset.gapSlider, Number(slider.value));
        const st = store.getState();
        await PathPilotAPI.saveAssessment({
          education: st.profile.education,
          fieldStudy: st.profile.fieldStudy,
          interests: st.interests,
          skills: st.skills,
          workStyle: st.workStyle,
          weeklyHours: st.profile.weeklyHours,
          completed: st.assessmentCompleted
        });
        showToast('Skill proficiency updated.');
        render();
      });
    });
  }

  function renderGapItem(s, tone) {
    const barClass = tone === 'mint' ? 'bar-mint' : tone === 'amber' ? 'bar-amber' : '';
    return `
      <div style="padding:12px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
        <div class="row-between" style="margin-bottom:6px">
          <strong style="font-size:.9rem">${esc(s.name)}</strong>
          <span class="mono" style="font-size:.82rem">${s.current}% / ${s.targetLevel}%</span>
        </div>
        <div class="bar ${barClass}" style="margin-bottom:8px"><span style="width:${Math.min(100, s.current)}%"></span></div>
        <div class="row-between" style="font-size:.78rem">
          <span class="muted">${s.gap > 0 ? `Gap: ${s.gap} pts` : 'Target met ✓'}</span>
          <input type="range" min="5" max="100" step="1" value="${Math.max(5, s.current)}"
            data-gap-slider="${esc(s.skillId)}" aria-label="Adjust ${esc(s.name)} level" style="width:110px;accent-color:var(--brand)">
        </div>
      </div>
    `;
  }

  await render();
}
