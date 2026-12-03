/* Reusable Interactive Skills & Proficiency Selector Component */

import { SKILL_CATALOG, SKILL_CATEGORIES } from '../data/skills.js';
import { getSkillName } from '../engine.js';
import { store } from '../store.js';
import { esc, proficiencyLabel, showToast } from '../utils.js';

export function mountSkillSelector(container, options = {}) {
  if (!container) return;
  let activeCategory = 'All';
  let query = '';
  const customInputId = `customSkill_${options.idSuffix || 'main'}`;
  const searchInputId = `skillSearch_${options.idSuffix || 'main'}`;
  const readSkills = () => (options.getSkills ? options.getSkills() : store.getState().skills || {});
  const writeSkill = (id, level) => {
    if (options.setSkill) {
      options.setSkill(id, level);
    } else {
      store.setSkillLevel(id, level);
    }
  };

  function render() {
    const state = store.getState();
    const selected = readSkills();
    const selectedEntries = Object.entries(selected);

    const allSkills = [...SKILL_CATALOG, ...(state.adminSkills || [])];
    const filteredSkills = allSkills.filter((skill) => {
      const catOk = activeCategory === 'All' || skill.category === activeCategory;
      const queryOk = !query || skill.name.toLowerCase().includes(query.toLowerCase());
      return catOk && queryOk;
    });

    container.innerHTML = `
      <div class="skill-selector">
        <div class="row-between">
          <div class="field" style="flex:1;min-width:210px">
            <label for="${searchInputId}" class="sr-only">Search skills</label>
            <input id="${searchInputId}" class="input" type="search" placeholder="Search skills (e.g., Python, SQL, Docker, Figma/UI)..." value="${esc(query)}">
          </div>
          <div class="row-wrap" style="flex:1;min-width:220px">
            <label for="${customInputId}" class="sr-only">Add custom skill</label>
            <input id="${customInputId}" class="input" type="text" placeholder="Add a custom skill..." style="flex:1">
            <button type="button" class="btn btn-light btn-sm" data-action="add-custom">+ Add</button>
          </div>
        </div>

        <div class="skill-cat-tabs" role="tablist" aria-label="Skill categories">
          ${SKILL_CATEGORIES.map((cat) => `
            <button type="button" class="choice ${activeCategory === cat ? 'selected' : ''}"
              data-cat="${esc(cat)}" role="tab" aria-selected="${activeCategory === cat}">
              ${esc(cat)}
            </button>
          `).join('')}
        </div>

        <div class="skill-pool" aria-label="Available skills">
          ${filteredSkills.length ? filteredSkills.map((skill) => {
            const isSelected = selected[skill.id] !== undefined;
            return `
              <button type="button" class="choice ${isSelected ? 'selected' : ''}" data-skill-toggle="${esc(skill.id)}" aria-pressed="${isSelected}">
                ${isSelected ? '✓ ' : '+ '}${esc(skill.name)}
              </button>
            `;
          }).join('') : `<p class="muted" style="margin:8px 0">No matching skills in this category. Add it as a custom skill above.</p>`}
        </div>

        <div>
          <div class="row-between" style="margin-bottom:10px">
            <strong>Selected Skills &amp; Self-Assessed Proficiency (${selectedEntries.length})</strong>
            <span class="field-hint">Adjust sliders from Beginner (10%) to Expert (95%)</span>
          </div>
          ${selectedEntries.length ? `
            <div class="selected-skills-list">
              ${selectedEntries.map(([skillId, level]) => `
                <div class="skill-prof-card">
                  <div class="skill-prof-head">
                    <strong style="font-size:.9rem">${esc(getSkillName(skillId))}</strong>
                    <button type="button" class="btn btn-ghost btn-sm" data-remove-skill="${esc(skillId)}" aria-label="Remove ${esc(getSkillName(skillId))}">✕</button>
                  </div>
                  <div class="row-between" style="font-size:.8rem">
                    <span class="pill pill-brand">${esc(proficiencyLabel(level))}</span>
                    <span class="mono">${level}%</span>
                  </div>
                  <input type="range" min="5" max="100" step="1" value="${level}"
                    aria-label="${esc(getSkillName(skillId))} proficiency"
                    data-skill-range="${esc(skillId)}">
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state">Select skills above to rate your current proficiency.</div>
          `}
        </div>
      </div>
    `;

    const searchEl = container.querySelector(`#${searchInputId}`);
    if (searchEl) {
      searchEl.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        query = e.target.value;
        render();
        const nextSearch = container.querySelector(`#${searchInputId}`);
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(pos, pos);
        }
      });
    }

    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.cat;
        render();
      });
    });

    container.querySelectorAll('[data-skill-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.skillToggle;
        const curr = readSkills()[id];
        writeSkill(id, curr !== undefined ? null : 55);
        render();
        options.onChange?.();
      });
    });

    container.querySelectorAll('[data-remove-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        writeSkill(btn.dataset.removeSkill, null);
        render();
        options.onChange?.();
      });
    });

    container.querySelectorAll('[data-skill-range]').forEach((slider) => {
      slider.addEventListener('input', (e) => {
        const id = slider.dataset.skillRange;
        const val = Number(e.target.value);
        writeSkill(id, val);
        const card = slider.closest('.skill-prof-card');
        if (card) {
          card.querySelector('.pill').textContent = proficiencyLabel(val);
          card.querySelector('.mono').textContent = `${val}%`;
        }
        options.onChange?.();
      });
    });

    const addCustom = () => {
      const input = container.querySelector(`#${customInputId}`);
      const raw = input?.value.trim();
      if (!raw) return;
      const id = raw.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (!id) return;
      writeSkill(id, 50);
      showToast(`Added custom skill "${raw}"`);
      render();
      options.onChange?.();
    };

    container.querySelector('[data-action="add-custom"]')?.addEventListener('click', addCustom);
    container.querySelector(`#${customInputId}`)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustom();
      }
    });
  }

  render();
  return { rerender: render };
}
