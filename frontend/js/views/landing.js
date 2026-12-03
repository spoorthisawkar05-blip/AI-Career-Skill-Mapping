/* Landing View — Preserves & Elevates PathPilot Identity */

import { CAREER_CATALOG } from '../data/careers.js';
import { DEMO_PERSONAS } from '../data/skills.js';
import { getSessionRole, store } from '../store.js';
import { esc, showToast } from '../utils.js';

export function renderLandingView(container, navigate) {
  const state = store.getState();
  const role = getSessionRole();

  const heroActions = !role
    ? `
      <a href="./login.html" class="btn btn-primary">Login to PathPilot →</a>
      <a href="#capabilitiesSection" class="btn btn-light">Explore Ecosystem</a>
    `
    : role === 'student'
      ? `
        <button type="button" class="btn btn-primary" data-go="assessment">
          ${state.assessmentCompleted ? 'Retake or Update Assessment →' : 'Start Career Assessment →'}
        </button>
        <button type="button" class="btn btn-light" data-go="account">My Account</button>
        <button type="button" class="btn btn-light" data-go="resume">My Resume</button>
        <button type="button" class="btn btn-mint" id="heroDemoBtn">✦ Load Demo Student</button>
      `
      : role === 'company'
        ? `
          <button type="button" class="btn btn-primary" data-go="company-dashboard">Open Company Dashboard →</button>
          <button type="button" class="btn btn-light" data-go="account">My Account</button>
        `
        : `
          <button type="button" class="btn btn-primary" data-go="admin-dashboard">Open Admin Dashboard →</button>
          <button type="button" class="btn btn-light" data-go="account">My Account</button>
        `;

  container.innerHTML = `
    <section class="shell hero">
      <div>
        <span class="eyebrow">✦ Team FARMS · IGNITRON 2K26</span>
        <h1>Your future is full of possibilities. <span>Map your path.</span></h1>
        <p class="hero-copy">
          PathPilot is an AI-driven career and skill mapping ecosystem for students—connecting your academic background,
          interests, and current skills to transparent career matches, skill-gap radar charts, and a personalized learning roadmap.
        </p>
        <div class="row-wrap" style="margin-bottom:22px">
          ${heroActions}
        </div>
        <div class="row-wrap muted" style="font-size:.86rem">
          <span class="pill pill-neutral">🎓 Built for students</span>
          <span class="pill pill-neutral">⚡ Local Demo Scoring Engine</span>
          <span class="pill pill-neutral">🔌 Backend &amp; AI API Ready</span>
        </div>
      </div>

      <div class="hero-art" aria-label="Illustrative career dashboard preview">
        <div class="hero-glow"></div>
        <div class="preview-window">
          <div class="row-between" style="margin-bottom:16px">
            <strong>Illustrative Career Snapshot</strong>
            <div class="preview-dots"><i></i><i></i><i></i></div>
          </div>
          <div style="background:var(--brand-soft);border-radius:16px;padding:15px;display:flex;gap:14px;align-items:center;margin-bottom:16px">
            <div style="width:46px;height:46px;display:grid;place-items:center;background:var(--surface);border-radius:14px;font-size:1.3rem">💻</div>
            <div style="flex:1">
              <strong style="display:block">Full-Stack Engineer</strong>
              <small class="muted">Demo match breakdown</small>
            </div>
            <span style="color:var(--brand);font-weight:850;font-size:1.2rem">86%</span>
          </div>
          <div class="stack-sm">
            <div>
              <div class="row-between" style="font-size:.8rem;margin-bottom:5px"><span>Skill Overlap (Demo)</span><strong>82%</strong></div>
              <div class="bar"><span style="width:82%"></span></div>
            </div>
            <div>
              <div class="row-between" style="font-size:.8rem;margin-bottom:5px"><span>Interest Alignment</span><strong>90%</strong></div>
              <div class="bar bar-mint"><span style="width:90%"></span></div>
            </div>
            <div>
              <div class="row-between" style="font-size:.8rem;margin-bottom:5px"><span>Work-Style Fit</span><strong>85%</strong></div>
              <div class="bar"><span style="width:85%"></span></div>
            </div>
          </div>
        </div>
        <div class="float-badge">
          <span style="color:var(--mint-ink);font-weight:800">✦ Next Milestone</span><br>
          <strong>REST API &amp; SQL Lab · Week 2</strong>
        </div>
      </div>
    </section>

    <section id="capabilitiesSection" class="shell" style="padding:20px 0 56px">
      <div style="text-align:center;max-width:680px;margin:0 auto 30px">
        <span class="eyebrow">ECOSYSTEM CAPABILITIES</span>
        <h2 style="font-size:clamp(1.7rem,3vw,2.4rem);margin:10px 0">From "what should I learn?" to an actionable career plan.</h2>
        <p class="muted">Role-based workspaces for Students, Company Partners, and Administrators with browser-local persistence.</p>
      </div>
      <div class="grid-3">
        <article class="card">
          <div class="feature-icon">🧭</div>
          <h3 style="margin-bottom:8px">5-Step Assessment</h3>
          <p class="muted" style="margin-bottom:14px">Captures studies, domain interests, cognitive work style, and slider-based skill proficiencies.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="assessment">${role === 'student' ? 'Open Assessment' : 'Login as Student'}</button>
        </article>
        <article class="card">
          <div class="feature-icon" style="background:var(--mint)">📊</div>
          <h3 style="margin-bottom:8px">Transparent Demo Scoring</h3>
          <p class="muted" style="margin-bottom:14px">Ranks career fits with clear breakdowns across skills, interests, and work style—no black box.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="recommendations">${role ? 'View Recommendations' : 'Login to Explore'}</button>
        </article>
        <article class="card">
          <div class="feature-icon" style="background:var(--peach)">⚖️</div>
          <h3 style="margin-bottom:8px">Side-by-Side Comparison</h3>
          <p class="muted" style="margin-bottom:14px">Compare 2–3 careers across readiness scores, missing skills, and overlaid skill radar charts.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="compare">${role === 'student' ? 'Compare Careers' : 'Login as Student'}</button>
        </article>
        <article class="card">
          <div class="feature-icon" style="background:var(--sky-bg)">🎯</div>
          <h3 style="margin-bottom:8px">Skill-Gap Radar Analysis</h3>
          <p class="muted" style="margin-bottom:14px">Spot mastered strengths vs. critical gaps with projected match-score boosts.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="skill-gap">${role === 'student' ? 'Analyze Skill Gaps' : 'Login as Student'}</button>
        </article>
        <article class="card">
          <div class="feature-icon" style="background:var(--amber-bg)">🗺️</div>
          <h3 style="margin-bottom:8px">Personalized Roadmap</h3>
          <p class="muted" style="margin-bottom:14px">Generates a 4-phase milestone timeline paced automatically to your weekly learning hours.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="roadmap">${role === 'student' ? 'Explore Roadmap' : 'Login as Student'}</button>
        </article>
        <article class="card">
          <div class="feature-icon">📄</div>
          <h3 style="margin-bottom:8px">Account &amp; Resume Hub</h3>
          <p class="muted" style="margin-bottom:14px">Manage your profile picture, upload a PDF resume, or generate a printable profile resume.</p>
          <button type="button" class="btn btn-light btn-sm" data-go="resume">${role === 'student' ? 'Open My Resume' : 'Login as Student'}</button>
        </article>
      </div>
    </section>

    <section class="shell" style="padding:10px 0 56px">
      <div style="text-align:center;max-width:650px;margin:0 auto 28px">
        <span class="eyebrow">ARCHITECTURE PIPELINE</span>
        <h2 style="font-size:clamp(1.55rem,2.8vw,2.15rem);margin:10px 0">Built for Team FARMS Cross-Module Integration</h2>
      </div>
      <div class="pipeline-grid">
        <div class="pipeline-step">
          <div class="pipeline-num">1</div>
          <h4 style="margin-bottom:6px">Role Login &amp; Account</h4>
          <p class="muted" style="font-size:.88rem;margin:0">Role-gated demo access for Students, Companies, and Administrators.</p>
        </div>
        <div class="pipeline-step">
          <div class="pipeline-num">2</div>
          <h4 style="margin-bottom:6px">API Adapter &amp; Demo Engine</h4>
          <p class="muted" style="font-size:.88rem;margin:0">Runs local rule-based scoring now; swaps cleanly to Member 2/3 REST endpoints.</p>
        </div>
        <div class="pipeline-step">
          <div class="pipeline-num">3</div>
          <h4 style="margin-bottom:6px">Gap &amp; Radar Analytics</h4>
          <p class="muted" style="font-size:.88rem;margin:0">Visualizes role benchmarks against student skill vectors using SVG charts.</p>
        </div>
        <div class="pipeline-step">
          <div class="pipeline-num">4</div>
          <h4 style="margin-bottom:6px">Resume &amp; Roadmap Sync</h4>
          <p class="muted" style="font-size:.88rem;margin:0">Milestones, skills, and saved profiles feed straight into your printable resume.</p>
        </div>
      </div>
    </section>

    <section class="shell" style="padding:10px 0 56px">
      <div class="view-header">
        <div>
          <span class="eyebrow">ILLUSTRATIVE TRACKS</span>
          <h2>Explore Demo Career Catalog (${CAREER_CATALOG.length} Tracks)</h2>
        </div>
        <button type="button" class="btn btn-light" data-go="recommendations">${role ? 'See Ranked Matches →' : 'Login to See Matches →'}</button>
      </div>
      <div class="grid-4">
        ${CAREER_CATALOG.slice(0, 4).map((career) => `
          <article class="card card-compact stack-sm">
            <div class="row-between">
              <span style="font-size:1.5rem">${career.icon}</span>
              <span class="pill pill-neutral">${esc(career.domain)}</span>
            </div>
            <strong>${esc(career.title)}</strong>
            <p class="muted" style="font-size:.84rem;margin:0">${esc(career.tagline)}</p>
            <button type="button" class="btn btn-ghost btn-sm" data-pick-career="${esc(career.id)}" style="align-self:flex-start;padding-left:0">
              Inspect track →
            </button>
          </article>
        `).join('')}
      </div>
    </section>

    <section class="shell" style="padding-bottom:24px">
      <div class="cta-banner">
        <h2>Ready to map your next step?</h2>
        <p>Sign in with your demo role to access personalized assessments, skill-gap radars, account management, and resume tools.</p>
        <div class="row-wrap" style="justify-content:center">
          ${role
            ? `<button type="button" class="btn btn-light" data-go="${role === 'company' ? 'company-dashboard' : role === 'admin' ? 'admin-dashboard' : 'assessment'}">Open Your Workspace →</button>`
            : `<a class="btn btn-light" href="./login.html">Login to PathPilot →</a>`}
          <a class="btn btn-ghost" href="./prototype-demo.html" style="color:#fff;border-color:rgba(255,255,255,.3)">View Original v1 Prototype</a>
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!getSessionRole()) {
        window.location.href = './login.html';
        return;
      }
      navigate(btn.dataset.go);
    });
  });

  container.querySelectorAll('[data-pick-career]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const activeRole = getSessionRole();
      if (!activeRole) {
        window.location.href = './login.html';
        return;
      }
      store.setTargetCareer(btn.dataset.pickCareer);
      navigate(activeRole === 'student' ? 'skill-gap' : 'recommendations');
    });
  });

  container.querySelector('#heroDemoBtn')?.addEventListener('click', () => {
    const persona = store.loadDemoPersona(DEMO_PERSONAS[0].id);
    showToast(`Loaded demo student: ${persona.profile.fullName}`);
    navigate('recommendations');
  });
}
