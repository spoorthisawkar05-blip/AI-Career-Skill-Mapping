/* AI Career Recommendation Dashboard (Transparent Local Demo Logic) */

import { PathPilotAPI } from '../api.js';
import { renderScoreRing } from '../components/charts.js';
import { openModal } from '../components/modal.js';
import { mountSkillSelector } from '../components/skillSelector.js';
import { DEMO_PERSONAS } from '../data/skills.js';
import { hasAssessmentInput } from '../engine.js';
import { getSessionRole, store } from '../store.js';
import { esc, showToast } from '../utils.js';

export async function renderRecommendationsView(container, navigate) {
  let domainFilter = 'All';
  let tierFilter = 'All';

  async function render() {
    const role = getSessionRole();
    const isAdminPreview = role === 'admin';
    const state = store.getState();
    const { mode, recommendations } = await PathPilotAPI.fetchRecommendations(state);
    const hasInput = hasAssessmentInput(state);
    const domains = ['All', ...new Set(recommendations.map((r) => r.career.domain))];

    const filtered = recommendations.filter((item) => {
      const domainOk = domainFilter === 'All' || item.career.domain === domainFilter;
      const tierOk = tierFilter === 'All' || item.readinessTier === tierFilter;
      return domainOk && tierOk;
    });

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">
              ${isAdminPreview
                ? '✦ ADMIN CATALOG PREVIEW'
                : mode === 'remote-api'
                  ? '✦ AI ENGINE RECOMMENDATIONS'
                  : '✦ LOCAL DEMO SCORING ENGINE'}
            </span>
            <h1>${isAdminPreview ? 'Career Catalog Preview' : `Career Recommendations for ${esc(state.profile.fullName || 'Student Explorer')}`}</h1>
            <p class="muted" style="margin:6px 0 0">
              ${isAdminPreview
                ? 'Previewing platform career tracks and current Admin-configured demo demand tiers.'
                : mode === 'local-demo'
                  ? 'Ranked using transparent local demo logic (50% Skills · 28% Interests · 18% Work Style · 4% Field Context) until Member 3\'s AI engine is connected.'
                  : 'Powered by Team FARMS AI Engine.'}
            </p>
          </div>
          <div class="row-wrap">
            ${isAdminPreview
              ? `<button type="button" class="btn btn-primary btn-sm" data-go="admin-dashboard">← Back to Admin Dashboard</button>`
              : `<button type="button" class="btn btn-light btn-sm" id="editSkillsModalBtn">Tune My Skills</button>
                 <button type="button" class="btn btn-primary btn-sm" data-go="compare">Compare Selected (${state.compareCareerIds.length})</button>`}
          </div>
        </div>

        ${!hasInput && !isAdminPreview ? `
          <div class="card" style="margin-bottom:22px;border-color:var(--brand);background:var(--brand-soft)">
            <div class="row-between">
              <div>
                <strong>Complete your assessment for personalized matches</strong>
                <p class="muted" style="margin:4px 0 0;font-size:.9rem">You have not added skills or interests yet, so default starter weights are shown below.</p>
              </div>
              <div class="row-wrap">
                <button type="button" class="btn btn-primary btn-sm" data-go="assessment">Start Assessment</button>
                <button type="button" class="btn btn-light btn-sm" id="recLoadDemoBtn">Load Demo Persona</button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="card card-compact" style="margin-bottom:22px">
          <div class="row-between">
            <div class="row-wrap">
              <strong style="font-size:.86rem">Domain:</strong>
              ${domains.map((d) => `
                <button type="button" class="choice ${domainFilter === d ? 'selected' : ''}" data-domain-filter="${esc(d)}">${esc(d)}</button>
              `).join('')}
            </div>
            <div class="row-wrap">
              <strong style="font-size:.86rem">Readiness:</strong>
              ${['All', 'Ready Soon', 'Moderate Ramp', 'Stretch Goal'].map((t) => `
                <button type="button" class="choice ${tierFilter === t ? 'selected' : ''}" data-tier-filter="${esc(t)}">${esc(t)}</button>
              `).join('')}
            </div>
          </div>
        </div>

        ${filtered.length ? `
          <div class="grid-2">
            ${filtered.map((item, idx) => {
              const { career, matchScore, breakdown, readinessTier, estimatedWeeks, gapSummary, explainability } = item;
              const isTarget = state.targetCareerId === career.id;
              const inCompare = state.compareCareerIds.includes(career.id);
              const tierClass = readinessTier === 'Ready Soon' ? 'pill-mint' : readinessTier === 'Moderate Ramp' ? 'pill-amber' : 'pill-sky';

              return `
                <article class="card career-card ${isTarget ? 'is-target' : ''}">
                  <div class="row-between" style="align-items:flex-start">
                    <div class="row-wrap" style="align-items:flex-start;flex:1">
                      <div style="width:48px;height:48px;border-radius:14px;background:var(--brand-soft);display:grid;place-items:center;font-size:1.4rem;flex-shrink:0">
                        ${career.icon}
                      </div>
                      <div style="flex:1;min-width:180px">
                        <div class="row-wrap" style="gap:6px;margin-bottom:4px">
                          <span class="pill pill-neutral">#${idx + 1} · ${esc(career.domain)}</span>
                          ${isTarget ? `<span class="pill pill-brand">Primary Target</span>` : ''}
                        </div>
                        <h3 style="font-size:1.2rem">${esc(career.title)}</h3>
                        <p class="muted" style="font-size:.88rem;margin:4px 0 0">${esc(career.tagline)}</p>
                      </div>
                    </div>
                    ${renderScoreRing(matchScore)}
                  </div>

                  <div class="row-wrap">
                    <span class="pill ${tierClass}">${esc(readinessTier)}</span>
                    <span class="pill pill-neutral">⏱ ~${estimatedWeeks} wks at ${state.profile.weeklyHours || 6}h/wk</span>
                    <span class="pill pill-neutral">${esc(career.illustrativeOutlook)}</span>
                  </div>

                  <div class="explain-grid">
                    <div>
                      <small class="muted" style="display:block;font-size:.74rem">Skills Fit</small>
                      <strong>${breakdown.skillScore}%</strong>
                      <div class="bar" style="height:6px;margin-top:4px"><span style="width:${breakdown.skillScore}%"></span></div>
                    </div>
                    <div>
                      <small class="muted" style="display:block;font-size:.74rem">Interests Fit</small>
                      <strong>${breakdown.interestScore}%</strong>
                      <div class="bar bar-mint" style="height:6px;margin-top:4px"><span style="width:${breakdown.interestScore}%"></span></div>
                    </div>
                    <div>
                      <small class="muted" style="display:block;font-size:.74rem">Work Style</small>
                      <strong>${breakdown.workStyleScore}%</strong>
                      <div class="bar" style="height:6px;margin-top:4px"><span style="width:${breakdown.workStyleScore}%"></span></div>
                    </div>
                  </div>

                  <ul style="margin:0;padding-left:18px;font-size:.86rem" class="muted">
                    ${explainability.map((line) => `<li>${esc(line)}</li>`).join('')}
                    <li>Skills status: ${gapSummary.masteredCount} mastered · ${gapSummary.strengthenCount} developing · ${gapSummary.missingCount} to learn</li>
                  </ul>

                  <div class="row-between" style="padding-top:10px;border-top:1px solid var(--line);margin-top:auto">
                    ${isAdminPreview ? `
                      <span class="muted" style="font-size:.82rem">Admin Preview Mode</span>
                      <button type="button" class="btn btn-ghost btn-sm" data-view-detail="${esc(career.id)}">Details</button>
                    ` : `
                      <div class="row-wrap">
                        <button type="button" class="btn btn-sm ${isTarget ? 'btn-mint' : 'btn-primary'}" data-set-target="${esc(career.id)}">
                          ${isTarget ? '✓ Primary Target' : 'Set as Target'}
                        </button>
                        <button type="button" class="btn btn-sm ${inCompare ? 'btn-mint' : 'btn-light'}" data-toggle-compare="${esc(career.id)}">
                          ${inCompare ? '✓ In Compare' : '+ Compare'}
                        </button>
                      </div>
                      <div class="row-wrap">
                        <button type="button" class="btn btn-ghost btn-sm" data-view-gap="${esc(career.id)}">Skill Gap</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-view-detail="${esc(career.id)}">Details</button>
                      </div>
                    `}
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="empty-state">No careers match the selected filter combination. Reset filters to view all tracks.</div>
        `}
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((el) => {
      el.addEventListener('click', () => navigate(el.dataset.go));
    });

    container.querySelector('#recLoadDemoBtn')?.addEventListener('click', () => {
      const persona = store.loadDemoPersona(DEMO_PERSONAS[0].id);
      showToast(`Loaded demo persona: ${persona.profile.fullName}`);
      render();
    });

    container.querySelectorAll('[data-domain-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        domainFilter = btn.dataset.domainFilter;
        render();
      });
    });

    container.querySelectorAll('[data-tier-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        tierFilter = btn.dataset.tierFilter;
        render();
      });
    });

    container.querySelectorAll('[data-set-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setTargetCareer(btn.dataset.setTarget);
        showToast('Updated primary target career.');
        render();
      });
    });

    container.querySelectorAll('[data-toggle-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ok = store.toggleCompareCareer(btn.dataset.toggleCompare);
        if (!ok) {
          showToast('Keep at least 2 careers selected for comparison.');
          return;
        }
        render();
      });
    });

    container.querySelectorAll('[data-view-gap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.setTargetCareer(btn.dataset.viewGap);
        navigate('skill-gap');
      });
    });

    container.querySelectorAll('[data-view-detail]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = recommendations.find((r) => r.career.id === btn.dataset.viewDetail);
        if (!item) return;
        const c = item.career;
        openModal({
          title: `${c.icon} ${esc(c.title)}`,
          bodyHtml: `
            <div class="stack-md">
              <p class="muted" style="margin:0">${esc(c.summary)}</p>
              <div class="row-wrap">
                <span class="pill pill-brand">Demo Match: ${item.matchScore}%</span>
                <span class="pill pill-neutral">${esc(c.illustrativeOutlook)}</span>
              </div>
              <div>
                <strong style="display:block;margin-bottom:6px">Typical Responsibilities</strong>
                <ul style="margin:0;padding-left:18px" class="muted">
                  ${c.responsibilities.map((r) => `<li>${esc(r)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <strong style="display:block;margin-bottom:6px">Required Skill Targets</strong>
                <div class="row-wrap">
                  ${c.requiredSkills.map((s) => `<span class="pill pill-neutral">${esc(s.name)} · ${s.targetLevel}%</span>`).join('')}
                </div>
              </div>
              ${!isAdminPreview ? `
                <div class="row-between" style="padding-top:12px;border-top:1px solid var(--line)">
                  <button type="button" class="btn btn-light btn-sm" id="modalOpenGapBtn">Analyze Skill Gaps</button>
                  <button type="button" class="btn btn-primary btn-sm" id="modalOpenRoadmapBtn">Open Learning Roadmap →</button>
                </div>
              ` : `
                <div class="row-between" style="padding-top:12px;border-top:1px solid var(--line)">
                  <span class="muted" style="font-size:.82rem">Admin Catalog Preview</span>
                  <button type="button" class="btn btn-primary btn-sm" id="modalBackAdminBtn">Manage in Admin Dashboard</button>
                </div>
              `}
            </div>
          `,
          onMount: (bodyEl, close) => {
            bodyEl.querySelector('#modalOpenGapBtn')?.addEventListener('click', () => {
              store.setTargetCareer(c.id);
              close();
              navigate('skill-gap');
            });
            bodyEl.querySelector('#modalOpenRoadmapBtn')?.addEventListener('click', () => {
              store.setTargetCareer(c.id);
              close();
              navigate('roadmap');
            });
            bodyEl.querySelector('#modalBackAdminBtn')?.addEventListener('click', () => {
              close();
              navigate('admin-dashboard');
            });
          }
        });
      });
    });

    container.querySelector('#editSkillsModalBtn')?.addEventListener('click', () => {
      openModal({
        title: 'Tune Your Skills &amp; Proficiencies',
        bodyHtml: `<div id="modalSkillMount"></div>`,
        onMount: (bodyEl) => {
          mountSkillSelector(bodyEl.querySelector('#modalSkillMount'), {
            idSuffix: 'modal',
            onChange: () => render()
          });
        }
      });
    });
  }

  await render();
}
