/* Student My Resume View — Uploaded PDF + Profile-Generated Resume Preview */

import { openModal } from '../components/modal.js';
import { CAREER_CATALOG } from '../data/careers.js';
import { getInterestLabel, getSkillName } from '../engine.js';
import { deleteBinaryFile, formatFileSize, getBinaryFile, saveBinaryFile } from '../fileStore.js';
import { store } from '../store.js';
import { esc, proficiencyLabel, showToast } from '../utils.js';

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const RESUME_KEY = 'student_resume_pdf';

export async function renderResumeView(container, navigate) {
  let activePdfUrl = null;

  function revokePdfUrl() {
    if (activePdfUrl) {
      URL.revokeObjectURL(activePdfUrl);
      activePdfUrl = null;
    }
  }

  async function render() {
    const state = store.getState();
    const p = state.profile;
    const rs = state.resumeState;

    const storedRecord = await getBinaryFile(RESUME_KEY);
    const hasUploadedPdf = Boolean(storedRecord?.blob);
    const pdfMeta = storedRecord
      ? { name: storedRecord.name, size: storedRecord.size, updatedAt: storedRecord.updatedAt }
      : null;

    const canGenerateFromProfile = Boolean(p.fullName?.trim() && p.email?.trim());
    const hasGeneratedPreview = Boolean(rs.generated && canGenerateFromProfile);

    const targetCareer = CAREER_CATALOG.find((c) => c.id === state.targetCareerId) || CAREER_CATALOG[0];
    const sortedSkills = Object.entries(state.skills || {}).sort((a, b) => b[1] - a[1]);
    const completedRoadmapItems = (targetCareer?.roadmapTemplates || []).filter((m) =>
      (state.completedMilestones || []).includes(m.id)
    );

    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header no-print">
          <div>
            <span class="eyebrow">MY RESUME · STUDENT</span>
            <h1>Resume Upload &amp; Profile Preview</h1>
            <p class="muted" style="margin:6px 0 0">
              Upload your existing PDF resume or generate a clean printable resume from your saved PathPilot profile.
            </p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="account">Edit My Account</button>
            <button type="button" class="btn btn-light btn-sm" data-go="assessment">Update Skills</button>
          </div>
        </div>

        <div class="grid-2 no-print" style="margin-bottom:24px;align-items:start">
          <!-- Card 1: Uploaded PDF Resume -->
          <section class="card stack-md">
            <div class="row-between">
              <div>
                <span class="pill pill-brand">Uploaded PDF Resume</span>
                <h2 style="margin-top:8px;font-size:1.35rem">Your Existing PDF File</h2>
              </div>
              <span class="pill ${hasUploadedPdf ? 'pill-mint' : 'pill-neutral'}">
                ${hasUploadedPdf ? 'PDF Uploaded' : 'None Uploaded'}
              </span>
            </div>

            <p class="muted" style="font-size:.86rem;margin:0">
              Accepts PDF files up to 5 MB. Stored as a binary Blob in browser IndexedDB (not in localStorage) for this device-local demo.
            </p>

            ${hasUploadedPdf ? `
              <div style="padding:14px;border-radius:14px;background:var(--mint);color:var(--mint-ink)">
                <strong style="display:block;font-size:.96rem">📄 ${esc(pdfMeta.name)}</strong>
                <small style="display:block;margin-top:4px">
                  Uploaded PDF · ${formatFileSize(pdfMeta.size)} · Saved ${new Date(pdfMeta.updatedAt).toLocaleString()}
                </small>
              </div>
              <div class="row-wrap">
                <button type="button" class="btn btn-primary btn-sm" id="viewPdfBtn">View PDF</button>
                <button type="button" class="btn btn-light btn-sm" id="downloadPdfBtn">Download PDF</button>
                <label class="btn btn-light btn-sm" for="resumePdfInput" style="cursor:pointer">Replace PDF</label>
                <button type="button" class="btn btn-ghost btn-sm" id="removePdfBtn" style="color:var(--rose-ink)">Remove</button>
              </div>
            ` : `
              <div class="empty-state">
                <strong style="display:block;color:var(--ink);margin-bottom:4px">No PDF resume uploaded yet</strong>
                <span style="font-size:.86rem">Select a .pdf file below to attach your existing resume.</span>
              </div>
              <div>
                <label class="btn btn-primary btn-sm" for="resumePdfInput" style="cursor:pointer">Upload PDF Resume</label>
              </div>
            `}

            <input id="resumePdfInput" type="file" accept="application/pdf,.pdf" class="sr-only">
            <p class="form-error" id="resumeUploadError" role="alert" style="margin:0"></p>
          </section>

          <!-- Card 2: Profile-Generated Resume Builder/Controls -->
          <section class="card stack-md">
            <div class="row-between">
              <div>
                <span class="pill pill-sky">Profile-Generated Resume</span>
                <h2 style="margin-top:8px;font-size:1.35rem">Generate from PathPilot Profile</h2>
              </div>
              <span class="pill ${hasGeneratedPreview ? 'pill-mint' : 'pill-neutral'}">
                ${hasGeneratedPreview ? 'Generated Preview Ready' : 'Not Generated'}
              </span>
            </div>

            ${!canGenerateFromProfile ? `
              <div class="empty-state">
                <strong style="display:block;color:var(--ink);margin-bottom:4px">Profile details needed first</strong>
                <p style="font-size:.86rem;margin-bottom:12px">Add at least your Full Name and Email in My Account before generating a resume preview.</p>
                <button type="button" class="btn btn-primary btn-sm" data-go="account">Complete My Account →</button>
              </div>
            ` : `
              <form id="resumeGenForm" class="stack-sm">
                <div class="field">
                  <label for="resHeadline">Target Headline (optional)</label>
                  <input id="resHeadline" class="input" type="text"
                    value="${esc(rs.headline || `${p.education || 'Student'} · ${targetCareer.title} Aspirant`)}"
                    placeholder="e.g., CS Undergraduate · Aspiring Full-Stack Engineer">
                </div>
                <div class="field">
                  <label for="resSummary">Career Summary (optional)</label>
                  <textarea id="resSummary" class="textarea" rows="2" placeholder="Uses your Account bio if left blank...">${esc(rs.summary || p.bio)}</textarea>
                </div>
                <div class="field">
                  <label for="resProjects">Highlighted Projects / Achievements (one per line, optional)</label>
                  <textarea id="resProjects" class="textarea" rows="3" placeholder="e.g., Built PathPilot career mapping module at IGNITRON 2K26">${esc(rs.projectsText)}</textarea>
                </div>
                <div class="row-wrap" style="margin-top:6px">
                  <button type="submit" class="btn btn-primary btn-sm">
                    ${hasGeneratedPreview ? 'Refresh Generated Resume' : 'Generate Resume Preview'}
                  </button>
                  ${hasGeneratedPreview ? `
                    <button type="button" class="btn btn-mint btn-sm" id="printGeneratedResumeBtn">Print / Save as PDF</button>
                    <button type="button" class="btn btn-ghost btn-sm" id="clearGeneratedBtn" style="color:var(--rose-ink)">Clear Preview</button>
                  ` : ''}
                </div>
              </form>
            `}
          </section>
        </div>

        <!-- Preview Output Sheet (Distinctly labeled as Profile-Generated Preview) -->
        ${hasGeneratedPreview ? `
          <article class="card resume-sheet" aria-label="Profile-generated resume preview">
            <div class="row-between no-print" style="margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--line)">
              <span class="pill pill-sky">Profile-Generated Resume Preview (Not an uploaded PDF)</span>
              <small class="muted">Generated ${rs.generatedAt ? new Date(rs.generatedAt).toLocaleString() : 'just now'}</small>
            </div>

            <header style="border-bottom:2px solid var(--brand);padding-bottom:14px;margin-bottom:18px">
              <h2 style="font-size:1.8rem;margin-bottom:4px">${esc(p.fullName)}</h2>
              <p style="font-weight:650;color:var(--brand-ink);margin:0 0 8px">
                ${esc(rs.headline || `${p.education} Student · ${p.preferredDomain}`)}
              </p>
              <div class="row-wrap muted" style="font-size:.88rem;gap:14px">
                <span>📧 ${esc(p.email)}</span>
                ${p.phone ? `<span>📞 ${esc(p.phone)}</span>` : ''}
                ${p.institution ? `<span>🎓 ${esc(p.institution)}</span>` : ''}
                ${p.githubUrl ? `<span>GitHub: ${esc(p.githubUrl)}</span>` : ''}
                ${p.linkedinUrl ? `<span>LinkedIn: ${esc(p.linkedinUrl)}</span>` : ''}
              </div>
            </header>

            <div class="stack-md">
              ${(rs.summary || p.bio) ? `
                <section>
                  <h3 class="resume-sec-title">Summary</h3>
                  <p style="margin:0;font-size:.94rem">${esc(rs.summary || p.bio)}</p>
                </section>
              ` : ''}

              <section>
                <h3 class="resume-sec-title">Education</h3>
                <p style="margin:0;font-size:.94rem">
                  <strong>${esc(p.education || 'Student')}</strong>${p.fieldStudy ? ` in ${esc(p.fieldStudy)}` : ''}
                  ${p.institution ? ` — ${esc(p.institution)}` : ''}
                  ${p.yearTerm ? ` (${esc(p.yearTerm)})` : ''}
                </p>
              </section>

              <section>
                <h3 class="resume-sec-title">Skills &amp; Self-Assessed Proficiency</h3>
                ${sortedSkills.length ? `
                  <div class="row-wrap">
                    ${sortedSkills.map(([id, lvl]) => `<span class="pill pill-neutral">${esc(getSkillName(id))} (${esc(proficiencyLabel(lvl))})</span>`).join('')}
                  </div>
                ` : `<p class="muted" style="margin:0;font-size:.9rem">No skills added yet—add skills in the Assessment view.</p>`}
              </section>

              ${(rs.projectsText || completedRoadmapItems.length) ? `
                <section>
                  <h3 class="resume-sec-title">Projects &amp; Completed Roadmap Milestones</h3>
                  <ul style="margin:0;padding-left:18px;font-size:.92rem">
                    ${rs.projectsText.split('\n').map((l) => l.trim()).filter(Boolean).map((line) => `<li>${esc(line)}</li>`).join('')}
                    ${completedRoadmapItems.map((m) => `<li>Completed PathPilot milestone: <strong>${esc(m.title)}</strong> (${esc(targetCareer.title)} track)</li>`).join('')}
                  </ul>
                </section>
              ` : ''}

              ${(state.interests || []).length ? `
                <section>
                  <h3 class="resume-sec-title">Focus Areas &amp; Interests</h3>
                  <p style="margin:0;font-size:.92rem">${esc(state.interests.map(getInterestLabel).join(' · '))}</p>
                </section>
              ` : ''}
            </div>
          </article>
        ` : `
          <div class="card empty-state no-print">
            <strong style="display:block;color:var(--ink);margin-bottom:4px">No generated resume preview active</strong>
            <span style="font-size:.88rem">Upload a PDF resume or generate a profile-based resume preview above when ready.</span>
          </div>
        `}
      </section>
    `;

    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });

    const pdfInput = container.querySelector('#resumePdfInput');
    const errEl = container.querySelector('#resumeUploadError');

    pdfInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        errEl.textContent = 'Invalid file type. Please upload a PDF (.pdf) resume.';
        pdfInput.value = '';
        return;
      }
      if (file.size > MAX_PDF_BYTES) {
        errEl.textContent = 'File exceeds 5 MB limit. Please upload a smaller PDF.';
        pdfInput.value = '';
        return;
      }
      errEl.textContent = '';
      const meta = await saveBinaryFile(RESUME_KEY, file, {
        name: file.name,
        type: 'application/pdf',
        size: file.size
      });
      store.updateResumeState({ uploadedPdfMeta: meta });
      showToast(`Uploaded PDF resume: ${file.name}`);
      render();
    });

    container.querySelector('#viewPdfBtn')?.addEventListener('click', async () => {
      const rec = await getBinaryFile(RESUME_KEY);
      if (!rec?.blob) {
        showToast('Uploaded PDF could not be found in browser storage.');
        return;
      }
      revokePdfUrl();
      activePdfUrl = URL.createObjectURL(rec.blob);
      openModal({
        title: `📄 ${esc(rec.name)}`,
        bodyHtml: `
          <div class="stack-md">
            <div class="row-between">
              <small class="muted">Uploaded PDF · ${formatFileSize(rec.size)}</small>
              <a href="${activePdfUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-light btn-sm">Open in New Tab ↗</a>
            </div>
            <iframe src="${activePdfUrl}" title="Uploaded PDF resume preview" style="width:100%;height:62vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>
          </div>
        `
      });
    });

    container.querySelector('#downloadPdfBtn')?.addEventListener('click', async () => {
      const rec = await getBinaryFile(RESUME_KEY);
      if (!rec?.blob) {
        showToast('Uploaded PDF could not be found in browser storage.');
        return;
      }
      const url = URL.createObjectURL(rec.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = rec.name || 'resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('Downloading uploaded PDF resume.');
    });

    container.querySelector('#removePdfBtn')?.addEventListener('click', async () => {
      await deleteBinaryFile(RESUME_KEY);
      revokePdfUrl();
      store.updateResumeState({ uploadedPdfMeta: null });
      showToast('Uploaded PDF resume removed.');
      render();
    });

    container.querySelector('#resumeGenForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      store.updateResumeState({
        generated: true,
        headline: container.querySelector('#resHeadline').value.trim(),
        summary: container.querySelector('#resSummary').value.trim(),
        projectsText: container.querySelector('#resProjects').value,
        generatedAt: new Date().toISOString()
      });
      showToast('Generated resume preview from your saved profile!');
      render();
    });

    container.querySelector('#printGeneratedResumeBtn')?.addEventListener('click', () => {
      window.print();
    });

    container.querySelector('#clearGeneratedBtn')?.addEventListener('click', () => {
      store.updateResumeState({ generated: false, generatedAt: null });
      showToast('Cleared generated resume preview.');
      render();
    });
  }

  await render();
}
