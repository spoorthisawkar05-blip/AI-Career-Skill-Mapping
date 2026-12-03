/* Reusable SVG Data Visualization Components */

import { esc } from '../utils.js';

export function renderScoreRing(score, size = 68, strokeColor = 'var(--brand)') {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 27;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return `
    <svg class="career-score-ring" width="${size}" height="${size}" viewBox="0 0 68 68" role="img" aria-label="Match score ${clamped}%">
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="var(--paper-alt)" stroke-width="6.5"></circle>
      <circle cx="34" cy="34" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="6.5"
        stroke-linecap="round" stroke-dasharray="${circ.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
        transform="rotate(-90 34 34)"></circle>
      <text x="34" y="38" text-anchor="middle" font-size="14" font-weight="800" fill="var(--ink)">${clamped}%</text>
    </svg>
  `;
}

/**
 * Render an accessible SVG radar chart.
 * @param {string[]} labels - Axis labels (3..8)
 * @param {Array<{name: string, values: number[], color: string, fill: string, dashed?: boolean}>} series
 * @param {number} size
 */
export function renderSkillRadar(labels, series, size = 340) {
  if (!labels.length || labels.length < 3) {
    return `<div class="empty-state">Not enough axes to draw radar chart.</div>`;
  }

  const width = Math.max(480, size + 130);
  const height = Math.max(340, size);
  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.min(width, height) * 0.29;
  const count = labels.length;
  const angleStep = (Math.PI * 2) / count;

  const pointAt = (idx, pct) => {
    const angle = -Math.PI / 2 + idx * angleStep;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)];
  };

  const gridLevels = [25, 50, 75, 100];
  const gridPolygons = gridLevels.map((lvl) => {
    const pts = labels.map((_, i) => pointAt(i, lvl).map((v) => v.toFixed(1)).join(',')).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="var(--line-strong)" stroke-width="1" opacity="0.65"></polygon>`;
  }).join('');

  const axesLines = labels.map((label, i) => {
    const [x2, y2] = pointAt(i, 100);
    const angle = -Math.PI / 2 + i * angleStep;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const lx = cx + (radius + 20) * cos;
    const ly = cy + (radius + 18) * sin;
    const anchor = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end';
    const shortLabel = label.length > 20 ? `${label.slice(0, 19)}…` : label;

    return `
      <line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--line-strong)" stroke-width="1" opacity="0.65"></line>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" dominant-baseline="middle"
        font-size="11.5" font-weight="700" fill="var(--muted)">${esc(shortLabel)}</text>
    `;
  }).join('');

  const seriesPolygons = series.map((s) => {
    const pts = s.values.map((v, i) => pointAt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');
    const dots = s.values.map((v, i) => {
      const [dx, dy] = pointAt(i, v);
      return `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="3.6" fill="${s.color}"></circle>`;
    }).join('');
    return `
      <polygon points="${pts}" fill="${s.fill}" stroke="${s.color}" stroke-width="2.2"
        ${s.dashed ? 'stroke-dasharray="5 4"' : ''}></polygon>
      ${dots}
    `;
  }).join('');

  const legend = series.map((s) => `
    <span class="pill pill-neutral" style="gap:6px">
      <span style="width:10px;height:10px;border-radius:50%;background:${s.color};display:inline-block"></span>
      ${esc(s.name)}
    </span>
  `).join('');

  return `
    <div class="radar-wrap">
      <svg width="100%" style="max-width:${width}px" viewBox="0 0 ${width} ${height}" role="img" aria-label="Skill profile radar chart">
        ${gridPolygons}
        ${axesLines}
        ${seriesPolygons}
      </svg>
      <div class="row-wrap" style="justify-content:center;margin-top:8px">${legend}</div>
    </div>
  `;
}

export function renderStudyActivityChart(studyLogs) {
  const recent = [...(studyLogs || [])].slice(0, 7).reverse();
  if (!recent.length) {
    return `<div class="empty-state">No study sessions logged yet. Log a session to see your trend.</div>`;
  }
  const maxHours = Math.max(3, ...recent.map((l) => Number(l.hours) || 0));

  return `
    <div style="display:grid;grid-template-columns:repeat(${recent.length}, minmax(0, 1fr));gap:10px;align-items:end;height:170px;padding-top:16px">
      ${recent.map((log) => {
        const hrs = Number(log.hours) || 0;
        const pct = Math.max(12, Math.round((hrs / maxHours) * 100));
        const label = (log.date || '').slice(5) || 'Log';
        return `
          <div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">
            <span style="font-size:.76rem;font-weight:750;color:var(--brand-ink)">${hrs}h</span>
            <div style="width:100%;max-width:44px;height:${pct}%;background:linear-gradient(180deg,var(--brand),#9b96ff);border-radius:10px 10px 4px 4px" title="${esc(log.topic)} (${hrs}h)"></div>
            <span style="font-size:.74rem;color:var(--muted)">${esc(label)}</span>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

export function renderCategoryMasteryBars(skillsMap, skillCatalog) {
  const grouped = new Map();
  for (const s of skillCatalog) {
    if (!grouped.has(s.category)) grouped.set(s.category, []);
    grouped.get(s.category).push(Number(skillsMap[s.id] || 0));
  }

  const rows = [...grouped.entries()].map(([cat, vals]) => {
    const activeVals = vals.filter((v) => v > 0);
    const avg = activeVals.length
      ? Math.round(activeVals.reduce((a, b) => a + b, 0) / activeVals.length)
      : 0;
    return { cat, avg, count: activeVals.length, total: vals.length };
  });

  return `
    <div class="stack-sm">
      ${rows.map((r) => `
        <div>
          <div class="row-between" style="font-size:.86rem;margin-bottom:5px">
            <strong>${esc(r.cat)} <span class="muted" style="font-weight:500">(${r.count}/${r.total})</span></strong>
            <span>${r.avg}%</span>
          </div>
          <div class="bar ${r.avg >= 70 ? 'bar-mint' : ''}">
            <span style="width:${r.avg}%"></span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
