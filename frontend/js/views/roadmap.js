/* Personalized Learning Roadmap View */

import { PathPilotAPI } from '../api.js';
import { CAREER_CATALOG } from '../data/careers.js';
import { getSkillName } from '../engine.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

export async function renderRoadmapView(container, navigate) {
  let statusFilter = 'all';

  async function render() {
    const state = store.getState();
    const { roadmap } = await PathPilotAPI.fetchRoadmap(state, state.targetCareerId);
    const { career, phases, totalMilestones, completedCount, completionPct, totalEstimatedHours, totalWeeks } = roadmap;
    const weeklyHours = Math.max(1, Number(state.profile.weeklyHours) || 6);

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">PERSONALIZED LEARNING ROADMAP</span>
            <h1>${career.icon} ${esc(career.title)} Roadmap</h1>
            <p class="muted" style="margin:6px 0 0">
              Paced at <strong>${weeklyHours} hrs/week</strong> (${totalEstimatedHours} estimated hours · ~${totalWeeks} weeks). Checking a milestone boosts its linked skill automatically.
            </p>
          </div>
          <div class="row-wrap">
            <label for="roadmapCareerSelect" class="sr-only">Choose target career</label>
            <select id="roadmapCareerSelect" class="select" style="width:auto;min-width:240px">
              ${CAREER_CATALOG.map((c) => `<option value="${esc(c.id)}" ${c.id === career.id ? 'selected' : ''}>${c.icon} ${esc(c.title)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-light btn-sm" data-go="progress">View Progress →</button>
          </div>
        </div>

        <div class="card" style="margin-bottom:22px">
          <div class="row-between" style="margin-bottom:10px">
            <div>
              <strong>Roadmap Completion: ${completedCount} / ${totalMilestones} milestones</strong>
              <span class="muted" style="font-size:.86rem;margin-left:8px">(${completionPct}%)</span>
            </div>
            <div class="row-wrap">
              ${['all', 'pending', 'completed'].map((f) => `
                <button type="button" class="choice ${statusFilter === f ? 'selected' : ''}" data-roadmap-filter="${f}">
                  ${f === 'all' ? 'All Milestones' : f === 'pending' ? 'Remaining' : 'Completed'}
                </button>
              `).join('')}
            </div>
          </div>
          <div class="bar bar-mint"><span style="width:${completionPct}%"></span></div>
        </div>

        <div class="stack-md">
          ${phases.map((phase) => {
            const items = phase.items.filter((item) => {
              if (statusFilter === 'pending') return !item.isCompleted;
              if (statusFilter === 'completed') return item.isCompleted;
              return true;
            });
            if (!items.length) return '';

            return `
              <section class="roadmap-phase stack-sm">
                <div class="row-between">
                  <h3>${esc(phase.phaseName)}</h3>
                  <span class="pill pill-neutral">${items.filter((i) => i.isCompleted).length}/${items.length} done</span>
                </div>
                <div class="stack-sm">
                  ${items.map((item) => {
                    const statusPill = item.isCompleted
                      ? 'pill-mint'
                      : item.isSkillReady
                        ? 'pill-sky'
                        : item.currentSkillLevel >= 35
                          ? 'pill-amber'
                          : 'pill-rose';
                    return `
                      <label class="milestone-item ${item.isCompleted ? 'completed' : ''}">
                        <input type="checkbox" class="milestone-check" data-milestone="${esc(item.id)}"
                          data-skill="${esc(item.skillId)}" ${item.isCompleted ? 'checked' : ''}>
                        <div style="flex:1">
                          <div class="row-between" style="margin-bottom:4px">
                            <strong style="font-size:1rem">${esc(item.title)}</strong>
                            <span class="pill ${statusPill}">${esc(item.statusLabel)}</span>
                          </div>
                          <p class="muted" style="font-size:.88rem;margin:0 0 8px">${esc(item.description)}</p>
                          <div class="row-wrap" style="font-size:.78rem">
                            <span class="pill pill-brand">📅 ${esc(item.weekWindow)}</span>
                            <span class="pill pill-neutral">⏱ ~${item.adjustedHours}h</span>
                            <span class="pill pill-neutral">📚 ${esc(item.resourceType)}</span>
                            <span class="pill pill-neutral">Skill: ${esc(getSkillName(item.skillId))} (${item.currentSkillLevel}% → ${item.targetSkillLevel}%)</span>
                          </div>
                        </div>
                      </label>
                    `;
                  }).join('')}
                </div>
              </section>
            `;
          }).join('')}
        </div>
      </section>
    `;

    container.querySelector('#roadmapCareerSelect')?.addEventListener('change', async (e) => {
      store.setTargetCareer(e.target.value);
      await PathPilotAPI.updateTargetCareer({ targetCareerId: e.target.value });
      render();
    });

    container.querySelector('[data-go="progress"]')?.addEventListener('click', () => navigate('progress'));

    container.querySelectorAll('[data-roadmap-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.roadmapFilter;
        render();
      });
    });

    container.querySelectorAll('[data-milestone]').forEach((checkbox) => {
      checkbox.addEventListener('change', async () => {
        const milestoneId = checkbox.dataset.milestone;
        const linkedSkillId = checkbox.dataset.skill;
        const isChecked = checkbox.checked;
        store.toggleMilestone(milestoneId, linkedSkillId);
        await PathPilotAPI.updateMilestones({
          milestoneId,
          completed: isChecked,
          linkedSkillId: isChecked ? linkedSkillId : null,
          completedMilestones: store.getState().completedMilestones
        });
        showToast(isChecked ? 'Milestone completed! Linked skill boosted.' : 'Milestone unmarked.');
        render();
      });
    });
  }

  await render();
}
