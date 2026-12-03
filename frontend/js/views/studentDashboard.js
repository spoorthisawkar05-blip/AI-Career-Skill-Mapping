/* PathPilot Student Dashboard — Inspired by GM University's LAKSHYA Internship & Placement Portal */

import { PathPilotAPI } from '../api.js';
import { renderScoreRing } from '../components/charts.js';
import { openModal } from '../components/modal.js';
import { analyzeSkillGaps, generatePersonalizedRoadmap, getSkillName, hasAssessmentInput } from '../engine.js';
import { getBinaryFile } from '../fileStore.js';
import { store } from '../store.js';
import { esc, showToast } from '../utils.js';

const APP_STATUSES = ['Saved', 'Applied', 'Shortlisted', 'Interviewing', 'Offer', 'Rejected'];

export async function renderStudentDashboardView(container, navigate) {
  let avatarUrl = null;
  let statusFilter = 'All';

  function revokeAvatar() {
    if (avatarUrl) {
      URL.revokeObjectURL(avatarUrl);
      avatarUrl = null;
    }
  }

  async function render() {
    const state = store.getState();
    const [dashData, healthData, avatarRec, pdfRec] = await Promise.all([
      PathPilotAPI.getStudentDashboard(),
      PathPilotAPI.getServiceHealth(),
      getBinaryFile('student_avatar'),
      getBinaryFile('student_resume_pdf')
    ]);

    revokeAvatar();
    if (avatarRec?.blob) {
      avatarUrl = URL.createObjectURL(avatarRec.blob);
    }

    const dbConnected = Boolean(dashData?.dbConnected ?? healthData?.mongodb?.connected);
    const aiReachable = Boolean(
      dashData?.aiSummary?.engineSource === 'python-ai-engine' || healthData?.aiEngine?.reachable
    );

    const cleanProfilePatch = Object.fromEntries(
      Object.entries(state.profile || {}).filter(([, val]) => val !== '' && val !== null && val !== undefined)
    );
    const p = dbConnected && dashData?.profile
      ? dashData.profile
      : { ...(dashData?.profile || {}), ...cleanProfilePatch };

    const skillsMap = dbConnected && Object.keys(dashData?.assessment?.skills || {}).length
      ? dashData.assessment.skills
      : Object.keys(state.skills || {}).length
        ? state.skills
        : dashData?.assessment?.skills || {};
    const interests = dbConnected && dashData?.assessment?.interests?.length
      ? dashData.assessment.interests
      : (state.interests || []).length
        ? state.interests
        : dashData?.assessment?.interests || [];

    const hasAssessment = Object.keys(skillsMap).length > 0 || interests.length > 0;
    const targetCareerId = dbConnected && dashData?.progress?.targetCareerId
      ? dashData.progress.targetCareerId
      : state.targetCareerId || dashData?.progress?.targetCareerId || 'fullstack-dev';

    const effectiveState = { ...state, profile: p, skills: skillsMap, interests, targetCareerId };

    let liveAiRecs = null;
    let liveAiGap = null;
    let liveAiRoadmap = null;

    if (hasAssessment && dashData?.aiSummary?.engineSource === 'python-ai-engine') {
      liveAiRecs = dashData.aiSummary.recommendations || [];
      liveAiGap = dashData.aiSummary.skillGap || null;
      liveAiRoadmap = dashData.aiSummary.roadmap || null;
    } else if (hasAssessment) {
      const [recRes, gapRes, roadRes] = await Promise.all([
        PathPilotAPI.fetchRecommendations(effectiveState),
        PathPilotAPI.fetchSkillGap(effectiveState, targetCareerId),
        PathPilotAPI.fetchRoadmap(effectiveState, targetCareerId)
      ]);
      if (recRes?.mode === 'python-ai-engine') {
        liveAiRecs = recRes.recommendations || [];
      }
      if (gapRes?.mode === 'python-ai-engine') {
        liveAiGap = gapRes.analysis?.aiRaw || null;
      }
      if (roadRes?.mode === 'python-ai-engine') {
        liveAiRoadmap = roadRes.roadmap?.aiRaw || null;
      }
    }

    // Prefer live Python AI Engine results when available; fall back to local rules ONLY if assessed
    const localGap = analyzeSkillGaps(effectiveState, targetCareerId);
    const localRoadmap = generatePersonalizedRoadmap(effectiveState, targetCareerId);

    const matchedRec = liveAiRecs?.find((r) => r.career?.id === targetCareerId) || liveAiRecs?.[0];
    const targetCareerTitle = matchedRec?.career?.title || dashData?.aiSummary?.topCareerTitle || localRoadmap.career.title;
    const aiMatchScore = matchedRec?.matchScore ?? dashData?.aiSummary?.matchScore ?? (hasAssessment ? localGap.currentMatch : null);
    const matchSourceLabel =
      liveAiRecs?.length
        ? 'Python AI Engine'
        : hasAssessment
          ? 'Local Demo Fallback'
          : 'Not Assessed';

    const coveredSkills = liveAiGap?.existing_skills || [...localGap.mastered, ...localGap.strengthen].map((s) => s.name);
    const missingSkills = liveAiGap?.missing_skills || localGap.missing.map((s) => s.name);
    const totalReqSkills = coveredSkills.length + missingSkills.length;
    const skillCoveragePct =
      liveAiGap?.skill_coverage_percentage !== undefined
        ? Math.round(liveAiGap.skill_coverage_percentage)
        : totalReqSkills
          ? Math.round((coveredSkills.length / totalReqSkills) * 100)
          : 0;

    // Roadmap preview items
    const aiRoadmapSteps = liveAiRoadmap?.roadmap || [];
    const completedSet = new Set(
      dbConnected && dashData?.progress?.completedMilestones
        ? dashData.progress.completedMilestones
        : state.completedMilestones || []
    );
    const previewMilestones = aiRoadmapSteps.length
      ? aiRoadmapSteps.slice(0, 4).map((step) => {
          const slug = String(step.skill).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          const id = `ai-${targetCareerId}-${slug}`;
          return {
            id,
            title: `Learn ${step.skill}`,
            detail: step.activity,
            completed: completedSet.has(id)
          };
        })
      : localRoadmap.phases.flatMap((ph) => ph.items).slice(0, 4).map((m) => ({
          id: m.id,
          title: m.title,
          detail: m.weekWindow,
          completed: Boolean(m.isCompleted)
        }));

    const totalRoadmapCount = aiRoadmapSteps.length
      ? aiRoadmapSteps.length + (liveAiRoadmap?.completed_skills?.length || 0)
      : localRoadmap.totalMilestones;
    const completedRoadmapCount = completedSet.size;
    const roadmapPct = totalRoadmapCount ? Math.min(100, Math.round((completedRoadmapCount / totalRoadmapCount) * 100)) : 0;

    // Profile & Resume completion (from actual available fields)
    const profileFields = [
      p.fullName,
      p.email,
      p.phone,
      p.institution,
      p.education,
      p.fieldStudy,
      p.graduationYear || p.yearTerm,
      p.experienceLevel,
      p.learningGoal || p.bio,
      Array.isArray(p.placementPriorities) && p.placementPriorities.length ? 'yes' : ''
    ];
    const filledFields = profileFields.filter((v) => String(v || '').trim().length > 0).length;
    const profilePct = dbConnected && dashData?.profileCompletion?.pct !== undefined
      ? dashData.profileCompletion.pct
      : Math.round((filledFields / profileFields.length) * 100);
    const hasUploadedPdf = Boolean(pdfRec?.blob);
    const hasGeneratedResume = Boolean(state.resumeState?.generated && p.fullName && p.email);
    const resumeStatusText = hasUploadedPdf
      ? `Uploaded PDF: ${pdfRec.name}`
      : hasGeneratedResume
        ? 'Profile-Generated Preview Ready'
        : 'No resume uploaded or generated';

    // Applications (real MongoDB records if connected, otherwise session/demo indicator)
    const applications = dbConnected
      ? dashData?.applications || []
      : state.applications || [];
    const filteredApps =
      statusFilter === 'All' ? applications : applications.filter((a) => a.status === statusFilter);
    const appStats = {
      total: applications.length,
      applied: applications.filter((a) => a.status === 'Applied' || a.status === 'Shortlisted').length,
      interviewing: applications.filter((a) => a.status === 'Interviewing').length,
      offers: applications.filter((a) => a.status === 'Offer').length
    };

    const opportunities = dashData?.opportunities || [
      {
        id: 'demo-opp-1',
        title: 'Frontend Engineering Intern (Demo)',
        companyName: 'NovaTech Labs (Demo Partner)',
        domain: 'Software & Cloud',
        workMode: 'Hybrid',
        requiredSkills: ['HTML & CSS', 'JavaScript (ES6+)', 'Git & Version Control'],
        isDemoData: true
      },
      {
        id: 'demo-opp-2',
        title: 'Data Analytics Trainee (Demo)',
        companyName: 'NovaTech Labs (Demo Partner)',
        domain: 'Data & AI',
        workMode: 'Remote',
        requiredSkills: ['SQL & Databases', 'Data Visualization', 'Excel / Spreadsheets'],
        isDemoData: true
      }
    ];

    const interviewPrep = dashData?.interviewPrep || {
      completedTopicsCount: (state.interviewPrep?.completedTopics || []).length,
      totalTopics: 4,
      confidenceRating: state.interviewPrep?.confidenceRating || 3
    };

    const recentActivity = dashData?.recentActivity?.length
      ? dashData.recentActivity
      : (state.studyLogs || []).slice(0, 4).map((l) => ({
          type: 'study',
          title: `Studied ${l.topic}`,
          meta: `+${l.hours}h · ${l.date}`
        }));

    const nextActions = dbConnected && dashData?.recommendedNextActions?.length
      ? dashData.recommendedNextActions
      : buildLocalNextActions({
          onboardingCompleted: Boolean(p.onboardingCompleted),
          profilePct,
          hasAssessment: hasAssessment || hasAssessmentInput(effectiveState),
          hasResume: hasUploadedPdf || hasGeneratedResume,
          topMissing: missingSkills[0],
          appsCount: applications.length
        });

    const initials = (p.fullName || 'ST').trim().slice(0, 2).toUpperCase();

    container.innerHTML = `
      <section class="shell view-section">
        <!-- Service & Database Honesty Banner -->
        <div class="card card-compact ${dbConnected ? '' : 'portal-alert-warn'}" style="margin-bottom:18px">
          <div class="row-between">
            <div class="row-wrap" style="gap:8px">
              <span class="pill ${dbConnected ? 'pill-mint' : 'pill-amber'}">
                ${dbConnected ? '● MongoDB Connected' : '● MongoDB Offline (Demo / Session Mode)'}
              </span>
              ${state.unsavedDemoMode ? `<span class="pill pill-rose">Unsaved Demo Mode (Not Persisted)</span>` : ''}
              <span class="pill ${aiReachable ? 'pill-brand' : 'pill-neutral'}">
                ${aiReachable ? '✦ Python AI Engine Live' : 'Local Demo Scoring Fallback'}
              </span>
              <span class="muted" style="font-size:.83rem">
                ${dbConnected
                  ? 'All placement applications, assessments, and roadmap updates persist to MongoDB.'
                  : 'MongoDB is not running on this machine. Real DB writes will notify you; demo items are clearly labeled.'}
              </span>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="refreshDashBtn">↻ Refresh</button>
          </div>
        </div>

        <!-- LAKSHYA-Inspired Portal Header & Student Identity Card -->
        <div class="card portal-hero-card" style="margin-bottom:22px">
          <div class="row-between" style="align-items:center">
            <div class="row-wrap" style="gap:16px;align-items:center">
              <div class="account-avatar-circle" style="width:70px;height:70px;font-size:1.25rem">
                ${avatarUrl ? `<img src="${avatarUrl}" alt="${esc(p.fullName || 'Student')}">` : `<span>${esc(initials)}</span>`}
              </div>
              <div>
                <span class="eyebrow">PATHPILOT STUDENT PORTAL · LAKSHYA INSPIRED</span>
                <h1 style="font-size:clamp(1.45rem,2.6vw,2rem);margin-top:6px">
                  Welcome back, ${esc(p.fullName || 'Student Explorer')}
                </h1>
                <p class="muted" style="margin:4px 0 0;font-size:.9rem">
                  ${esc(p.institution || 'Add your institution in My Account')}
                  ${p.education ? ` · ${esc(p.education)}` : ''}
                  ${p.fieldStudy ? ` · ${esc(p.fieldStudy)}` : ''}
                  ${p.yearTerm ? ` (${esc(p.yearTerm)})` : ''}
                </p>
              </div>
            </div>

            <div class="portal-target-box">
              <small class="muted" style="display:block;font-size:.76rem;text-transform:uppercase;letter-spacing:.04em">Target Career Track</small>
              <strong style="font-size:1.05rem;display:block;margin:3px 0 8px">${esc(targetCareerTitle)}</strong>
              <div class="row-wrap">
                <button type="button" class="btn btn-primary btn-sm" data-go="onboarding">
                  ${p.onboardingCompleted ? 'Update Onboarding' : 'Start Onboarding →'}
                </button>
                <button type="button" class="btn btn-light btn-sm" data-go="recommendations">Careers</button>
                <button type="button" class="btn btn-light btn-sm" data-go="account">Account</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Career Readiness Overview KPIs (Actual Available Data Only) -->
        <div class="grid-4" style="margin-bottom:22px">
          <article class="card kpi-card">
            <span class="muted" style="font-size:.82rem;font-weight:700">Career Readiness Score</span>
            <div class="row-between">
              <span class="kpi-value" style="color:var(--brand)">
                ${aiMatchScore !== null ? `${aiMatchScore}%` : '—'}
              </span>
              ${aiMatchScore !== null ? renderScoreRing(aiMatchScore, 52) : `<span class="pill pill-neutral">Pending</span>`}
            </div>
            <small class="muted">${esc(matchSourceLabel)}</small>
          </article>

          <article class="card kpi-card">
            <span class="muted" style="font-size:.82rem;font-weight:700">Skills Coverage</span>
            <span class="kpi-value">${hasAssessment ? `${skillCoveragePct}%` : `${Object.keys(skillsMap).length} skills`}</span>
            <div class="bar bar-mint"><span style="width:${hasAssessment ? skillCoveragePct : 0}%"></span></div>
            <small class="muted">${coveredSkills.length} matched · ${missingSkills.length} gaps</small>
          </article>

          <article class="card kpi-card">
            <span class="muted" style="font-size:.82rem;font-weight:700">Roadmap Milestones</span>
            <span class="kpi-value">${completedRoadmapCount}/${totalRoadmapCount}</span>
            <div class="bar"><span style="width:${roadmapPct}%"></span></div>
            <small class="muted">${roadmapPct}% completed</small>
          </article>

          <article class="card kpi-card">
            <span class="muted" style="font-size:.82rem;font-weight:700">Placement Pipeline</span>
            <span class="kpi-value">${appStats.total}</span>
            <small class="muted">
              ${appStats.applied} applied · ${appStats.interviewing} interviewing · ${appStats.offers} offers
            </small>
          </article>
        </div>

        <!-- Main Portal Workspace Grid -->
        <div class="portal-main-grid">
          <!-- Left Column -->
          <div class="stack-md">
            <!-- Skills & Skill-Gap Summary -->
            <section class="card stack-sm">
              <div class="row-between">
                <div>
                  <h3>Skills &amp; Skill-Gap Summary</h3>
                  <small class="muted">Target role: ${esc(targetCareerTitle)}</small>
                </div>
                <div class="row-wrap">
                  <button type="button" class="btn btn-light btn-sm" data-go="assessment">Update Skills</button>
                  <button type="button" class="btn btn-primary btn-sm" data-go="skill-gap">Gap Radar →</button>
                </div>
              </div>

              ${hasAssessment ? `
                <div class="grid-2">
                  <div style="padding:12px;border-radius:12px;background:var(--paper)">
                    <strong style="font-size:.86rem;display:block;margin-bottom:6px">Covered Skills (${coveredSkills.length})</strong>
                    <div class="row-wrap">
                      ${coveredSkills.length
                        ? coveredSkills.slice(0, 6).map((s) => `<span class="pill pill-mint">✓ ${esc(getSkillName(s))}</span>`).join('')
                        : `<span class="muted" style="font-size:.84rem">No matched role skills yet.</span>`}
                    </div>
                  </div>
                  <div style="padding:12px;border-radius:12px;background:var(--paper)">
                    <strong style="font-size:.86rem;display:block;margin-bottom:6px">Priority Skill Gaps (${missingSkills.length})</strong>
                    <div class="row-wrap">
                      ${missingSkills.length
                        ? missingSkills.slice(0, 6).map((s) => `<span class="pill pill-rose">${esc(getSkillName(s))}</span>`).join('')
                        : `<span class="pill pill-mint">All sample role skills covered!</span>`}
                    </div>
                  </div>
                </div>
              ` : `
                <div class="empty-state">
                  No skills assessment recorded yet. Complete the 5-step assessment to view your live AI skill-gap summary.
                  <div style="margin-top:10px">
                    <button type="button" class="btn btn-primary btn-sm" data-go="assessment">Start Assessment →</button>
                  </div>
                </div>
              `}
            </section>

            <!-- Personalized Career Roadmap & Milestones -->
            <section class="card stack-sm">
              <div class="row-between">
                <div>
                  <h3>Career Roadmap &amp; Milestones</h3>
                  <small class="muted">${completedRoadmapCount} of ${totalRoadmapCount} milestones completed</small>
                </div>
                <button type="button" class="btn btn-light btn-sm" data-go="roadmap">Full Roadmap →</button>
              </div>
              <div class="stack-sm">
                ${previewMilestones.map((m) => `
                  <div class="row-between" style="padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:${m.completed ? 'var(--mint)' : 'var(--paper)'}">
                    <div>
                      <strong style="font-size:.9rem">${m.completed ? '✓ ' : ''}${esc(m.title)}</strong>
                      <small class="muted" style="display:block;font-size:.78rem">${esc(m.detail)}</small>
                    </div>
                    <span class="pill ${m.completed ? 'pill-mint' : 'pill-neutral'}">${m.completed ? 'Completed' : 'Pending'}</span>
                  </div>
                `).join('')}
              </div>
            </section>

            <!-- Placement Application Tracking (LAKSHYA Portal Core) -->
            <section class="card stack-md" id="placementTrackerCard">
              <div class="row-between">
                <div>
                  <h3>Placement &amp; Internship Application Tracker</h3>
                  <small class="muted">
                    ${dbConnected
                      ? 'Synced with MongoDB placement_applications collection'
                      : 'MongoDB offline — connect MongoDB for permanent server persistence'}
                  </small>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="addApplicationBtn">+ Track Application</button>
              </div>

              <div class="row-wrap">
                ${['All', ...APP_STATUSES].map((st) => `
                  <button type="button" class="choice ${statusFilter === st ? 'selected' : ''}" data-app-filter="${esc(st)}">
                    ${esc(st)}
                  </button>
                `).join('')}
              </div>

              ${filteredApps.length ? `
                <div class="stack-sm">
                  ${filteredApps.map((app) => `
                    <div style="padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--paper)">
                      <div class="row-between" style="margin-bottom:6px">
                        <div>
                          <strong>${esc(app.roleTitle)}</strong>
                          <span class="muted"> · ${esc(app.companyName)}</span>
                        </div>
                        <div class="row-wrap">
                          ${app.isDemoOnly ? `<span class="pill pill-amber">Demo Session Only</span>` : ''}
                          <select class="select" style="width:auto;padding:4px 8px;font-size:.8rem" data-app-status="${esc(app.id)}" aria-label="Status for ${esc(app.roleTitle)}">
                            ${APP_STATUSES.map((s) => `<option value="${esc(s)}" ${app.status === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                          </select>
                          <button type="button" class="btn btn-ghost btn-sm" data-delete-app="${esc(app.id)}" aria-label="Remove application" style="color:var(--rose-ink)">✕</button>
                        </div>
                      </div>
                      <small class="muted">
                        ${esc(app.sourceType || 'On-Campus')}
                        ${app.deadline ? ` · Deadline: ${esc(app.deadline)}` : ''}
                        ${app.notes ? ` · ${esc(app.notes)}` : ''}
                      </small>
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="empty-state">
                  No tracked applications${statusFilter !== 'All' ? ` with status "${esc(statusFilter)}"` : ' yet'}. Apply to a campus opportunity below or click <strong>+ Track Application</strong>.
                </div>
              `}

              <div style="padding-top:12px;border-top:1px solid var(--line)">
                <div class="row-between" style="margin-bottom:10px">
                  <strong style="font-size:.92rem">Approved Campus &amp; Partner Opportunities</strong>
                  <span class="pill ${opportunities.some((o) => o.isDemoData) ? 'pill-amber' : 'pill-mint'}">
                    ${opportunities.some((o) => o.isDemoData) ? 'Demo Partner Postings' : 'Live Partner Postings'}
                  </span>
                </div>
                <div class="grid-2">
                  ${opportunities.slice(0, 4).map((opp) => `
                    <div style="padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--paper)">
                      <strong style="display:block;font-size:.9rem">${esc(opp.title)}</strong>
                      <small class="muted" style="display:block;margin-bottom:8px">
                        ${esc(opp.companyName || 'Partner Company')} · ${esc(opp.workMode)}
                      </small>
                      <button type="button" class="btn btn-light btn-sm"
                        data-quick-apply="${esc(opp.id)}"
                        data-opp-title="${esc(opp.title)}"
                        data-opp-company="${esc(opp.companyName || 'Partner Organization')}">
                        + Track / Apply
                      </button>
                    </div>
                  `).join('')}
                </div>
              </div>
            </section>
          </div>

          <!-- Right Column -->
          <div class="stack-md">
            <!-- Profile & Resume Completion -->
            <section class="card stack-sm">
              <div class="row-between">
                <h3>Profile &amp; Resume Readiness</h3>
                <span class="pill ${profilePct >= 80 && (hasUploadedPdf || hasGeneratedResume) ? 'pill-mint' : 'pill-amber'}">
                  ${profilePct}% Profile
                </span>
              </div>
              <div class="bar bar-mint"><span style="width:${profilePct}%"></span></div>
              <small class="muted">${filledFields}/${profileFields.length} core account fields completed</small>

              <div style="padding:11px 13px;border-radius:12px;background:var(--paper);border:1px solid var(--line)">
                <small class="muted" style="display:block;font-size:.75rem">Resume Status</small>
                <strong style="font-size:.88rem">${esc(resumeStatusText)}</strong>
              </div>

              <div class="row-wrap">
                <button type="button" class="btn btn-light btn-sm" data-go="account">My Account</button>
                <button type="button" class="btn btn-primary btn-sm" data-go="resume">My Resume →</button>
              </div>
            </section>

            <!-- Interview Preparation Entry Point -->
            <section class="card stack-sm" style="border-color:var(--brand)">
              <div class="row-between">
                <span class="pill pill-brand">Interview Prep Entry</span>
                <span class="muted" style="font-size:.82rem">${interviewPrep.completedTopicsCount}/${interviewPrep.totalTopics} topics</span>
              </div>
              <h3 style="margin-top:4px">Interview Readiness Studio</h3>
              <p class="muted" style="font-size:.86rem;margin:0">
                Practice technical &amp; behavioral STAR prompts tailored to <strong>${esc(targetCareerTitle)}</strong> and track confidence.
              </p>
              <div class="row-between">
                <small class="muted">Confidence: <strong>${interviewPrep.confidenceRating}/5</strong></small>
                <button type="button" class="btn btn-primary btn-sm" data-go="interview-prep">Start Interview Prep →</button>
              </div>
            </section>

            <!-- Recommended Next Actions -->
            <section class="card stack-sm">
              <h3>Recommended Next Actions</h3>
              ${nextActions.length ? `
                <div class="stack-sm">
                  ${nextActions.slice(0, 4).map((act) => `
                    <button type="button" class="portal-action-item" data-go="${esc(act.route)}">
                      <div>
                        <strong style="display:block;font-size:.88rem">${esc(act.title)}</strong>
                        <small class="muted">${esc(act.detail)}</small>
                      </div>
                      <span aria-hidden="true">→</span>
                    </button>
                  `).join('')}
                </div>
              ` : `<div class="empty-state">All core readiness steps are up to date!</div>`}
            </section>

            <!-- Recent Activity -->
            <section class="card stack-sm">
              <div class="row-between">
                <h3>Recent Activity</h3>
                <button type="button" class="btn btn-ghost btn-sm" data-go="progress">Full Progress</button>
              </div>
              ${recentActivity.length ? `
                <div>
                  ${recentActivity.map((ev) => `
                    <div class="activity-item">
                      <div>
                        <strong style="display:block;font-size:.86rem">${esc(ev.title)}</strong>
                        <small class="muted">${esc(ev.meta)}</small>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : `<div class="empty-state">No recent activity recorded yet.</div>`}
            </section>
          </div>
        </div>
      </section>
    `;

    bindEvents(dbConnected);
  }

  function buildLocalNextActions({ onboardingCompleted, profilePct, hasAssessment, hasResume, topMissing, appsCount }) {
    const list = [];
    if (!onboardingCompleted || profilePct < 80) {
      list.push({
        title: onboardingCompleted ? 'Complete Student Profile' : 'Complete 6-Step Student Onboarding',
        detail: `Profile is ${profilePct}% complete`,
        route: onboardingCompleted ? 'account' : 'onboarding'
      });
    }
    if (!hasAssessment) {
      list.push({ title: 'Take Career & Skill Assessment', detail: 'Unlock AI career & gap scoring', route: 'assessment' });
    }
    if (topMissing) {
      list.push({ title: `Close Gap: ${getSkillName(topMissing)}`, detail: 'Practice in Skill-Gap & Roadmap', route: 'skill-gap' });
    }
    if (!hasResume) {
      list.push({ title: 'Upload or Generate Resume', detail: 'Prepare PDF for placement drives', route: 'resume' });
    }
    if (appsCount === 0) {
      list.push({ title: 'Track Placement Applications', detail: 'Log campus or off-campus roles', route: 'dashboard' });
    }
    return list;
  }

  function openNewApplicationModal(dbConnected, preset = {}) {
    openModal({
      title: 'Track Placement / Internship Application',
      bodyHtml: `
        <form id="newAppForm" class="stack-md" novalidate>
          ${!dbConnected ? `
            <div style="padding:10px 12px;border-radius:10px;background:var(--amber-bg);color:var(--amber-ink);font-size:.82rem">
              <strong>MongoDB Offline:</strong> Real database persistence requires MongoDB running. Submitting will check the API and report database status honestly.
            </div>
          ` : ''}
          <div class="grid-2">
            <div class="field">
              <label for="appCompany">Company Name <span aria-hidden="true">*</span></label>
              <input id="appCompany" class="input" type="text" required value="${esc(preset.companyName || '')}" placeholder="e.g., NovaTech Labs">
            </div>
            <div class="field">
              <label for="appRole">Role Title <span aria-hidden="true">*</span></label>
              <input id="appRole" class="input" type="text" required value="${esc(preset.roleTitle || '')}" placeholder="e.g., Software Engineering Intern">
            </div>
            <div class="field">
              <label for="appSource">Drive / Source</label>
              <select id="appSource" class="select">
                <option value="On-Campus (LAKSHYA)">On-Campus (LAKSHYA)</option>
                <option value="Off-Campus Portal">Off-Campus Portal</option>
                <option value="Referral / Alumni">Referral / Alumni</option>
              </select>
            </div>
            <div class="field">
              <label for="appStatus">Current Status</label>
              <select id="appStatus" class="select">
                ${APP_STATUSES.map((s) => `<option value="${esc(s)}" ${s === 'Applied' ? 'selected' : ''}>${esc(s)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="appDeadline">Drive / Deadline Date</label>
              <input id="appDeadline" class="input" type="date">
            </div>
          </div>
          <div class="field">
            <label for="appNotes">Notes (Round details, resume version, etc.)</label>
            <textarea id="appNotes" class="textarea" rows="2"></textarea>
          </div>
          <p class="form-error" id="appFormErr" role="alert"></p>
          <div class="row-between">
            <span></span>
            <button type="submit" class="btn btn-primary btn-sm">Save Application</button>
          </div>
        </form>
      `,
      onMount: (bodyEl, close) => {
        bodyEl.querySelector('#newAppForm')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const err = bodyEl.querySelector('#appFormErr');
          const companyName = bodyEl.querySelector('#appCompany').value.trim();
          const roleTitle = bodyEl.querySelector('#appRole').value.trim();
          if (!companyName || companyName.length < 2) {
            err.textContent = 'Please enter the company name.';
            return;
          }
          if (!roleTitle || roleTitle.length < 2) {
            err.textContent = 'Please enter the role title.';
            return;
          }
          const payload = {
            postingId: preset.postingId || null,
            companyName,
            roleTitle,
            sourceType: bodyEl.querySelector('#appSource').value,
            status: bodyEl.querySelector('#appStatus').value,
            deadline: bodyEl.querySelector('#appDeadline').value,
            notes: bodyEl.querySelector('#appNotes').value.trim()
          };

          try {
            const res = await PathPilotAPI.createApplication(payload);
            close();
            showToast(res?.persisted ? 'Application saved to MongoDB!' : 'Application added.');
            render();
          } catch (apiErr) {
            err.textContent = apiErr.message || 'Unable to persist application (MongoDB unavailable).';
          }
        });
      }
    });
  }

  function bindEvents(dbConnected) {
    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    container.querySelector('#refreshDashBtn')?.addEventListener('click', () => {
      showToast('Refreshing Student Dashboard...');
      render();
    });

    container.querySelector('#addApplicationBtn')?.addEventListener('click', () => {
      openNewApplicationModal(dbConnected);
    });

    container.querySelectorAll('[data-quick-apply]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openNewApplicationModal(dbConnected, {
          postingId: btn.dataset.quickApply,
          roleTitle: btn.dataset.oppTitle,
          companyName: btn.dataset.oppCompany
        });
      });
    });

    container.querySelectorAll('[data-app-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        statusFilter = btn.dataset.appFilter;
        render();
      });
    });

    container.querySelectorAll('[data-app-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        try {
          await PathPilotAPI.updateApplication(sel.dataset.appStatus, { status: sel.value });
          showToast(`Updated application status to ${sel.value}.`);
          render();
        } catch (err) {
          showToast(err.message || 'Could not update status (MongoDB unavailable).');
          render();
        }
      });
    });

    container.querySelectorAll('[data-delete-app]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await PathPilotAPI.deleteApplication(btn.dataset.deleteApp);
          showToast('Application removed.');
          render();
        } catch (err) {
          showToast(err.message || 'Could not remove application (MongoDB unavailable).');
        }
      });
    });
  }

  await render();
}
