/* Role-Aware My Account View (Student, Company, Administrator) */

import { PathPilotAPI } from '../api.js';
import { EDUCATION_LEVELS, LEARNING_STYLES, PREFERRED_DOMAINS, STUDY_FIELDS, WEEKLY_HOUR_OPTIONS } from '../data/questions.js';
import { deleteBinaryFile, formatFileSize, getBinaryFile, saveBinaryFile } from '../fileStore.js';
import { getSessionRole, store } from '../store.js';
import { esc, showToast } from '../utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+]?[\d\s()-]{7,18}$/;
const URL_RE = /^https?:\/\/.+/i;
const ALLOWED_IMG_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMG_BYTES = 2 * 1024 * 1024;

function isValidPhone(value) {
  const digits = value.replace(/\D/g, '');
  return PHONE_RE.test(value) && digits.length >= 7 && digits.length <= 15;
}

export async function renderAccountView(container, navigate, triggerLogout) {
  const role = getSessionRole();
  if (!role) return;

  let isEditing = false;
  let activeAvatarUrl = null;

  function revokeAvatarUrl() {
    if (activeAvatarUrl) {
      URL.revokeObjectURL(activeAvatarUrl);
      activeAvatarUrl = null;
    }
  }

  async function loadAvatarPreview(avatarKey) {
    revokeAvatarUrl();
    const record = await getBinaryFile(avatarKey);
    if (record?.blob) {
      activeAvatarUrl = URL.createObjectURL(record.blob);
    }
    return { url: activeAvatarUrl, record };
  }

  async function render() {
    const state = store.getState();

    if (role === 'student') {
      const p = state.profile;
      const { url } = await loadAvatarPreview('student_avatar');
      if (!p.fullName && !p.email) {
        isEditing = true;
      }
      renderStudentAccount(state, p, url);
      return;
    }

    if (role === 'company') {
      const c = state.companyAccount;
      const { url } = await loadAvatarPreview('company_avatar');
      renderCompanyAccount(c, url);
      return;
    }

    renderAdminAccount(state.adminAccount);
  }

  function renderAvatarBlock(imageUrl, fallbackText, uploadLabel, meta, canEdit) {
    const initials = (fallbackText || 'PP').trim().slice(0, 2).toUpperCase();
    return `
      <div class="account-avatar-row">
        <div class="account-avatar-circle" aria-label="Profile picture preview">
          ${imageUrl
            ? `<img src="${imageUrl}" alt="${esc(fallbackText || 'Profile')} avatar">`
            : `<span>${esc(initials)}</span>`}
        </div>
        <div class="stack-sm" style="flex:1;min-width:200px">
          <div>
            <strong>${esc(uploadLabel)}</strong>
            <p class="muted" style="font-size:.82rem;margin:2px 0 0">
              PNG, JPG, or WebP up to 2 MB. Stored locally in browser IndexedDB (demo prototype limitation: device-local only).
            </p>
            ${meta ? `<small class="muted">Current image: ${esc(meta.name)} (${formatFileSize(meta.size)})</small>` : ''}
          </div>
          ${canEdit ? `
            <div class="row-wrap">
              <label class="btn btn-light btn-sm" for="avatarFileInput" style="cursor:pointer">
                ${imageUrl ? 'Change Photo' : 'Upload Photo'}
              </label>
              <input id="avatarFileInput" type="file" accept="image/png,image/jpeg,image/webp" class="sr-only">
              ${imageUrl ? `<button type="button" class="btn btn-ghost btn-sm" id="removeAvatarBtn" style="color:var(--rose-ink)">Remove Photo</button>` : ''}
            </div>
          ` : ''}
          <p class="form-error" id="avatarError" role="alert" style="margin:0"></p>
        </div>
      </div>
    `;
  }

  function renderStudentAccount(state, p, avatarUrl) {
    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">MY ACCOUNT · STUDENT</span>
            <h1>${esc(p.fullName || 'Student Account')}</h1>
            <p class="muted" style="margin:6px 0 0">Manage your personal details, academic background, and profile links.</p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="onboarding">Onboarding Wizard</button>
            <button type="button" class="btn btn-light btn-sm" data-go="resume">My Resume →</button>
            ${!isEditing
              ? `<button type="button" class="btn btn-primary btn-sm" id="enterEditBtn">Edit Profile</button>`
              : `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>`}
            <button type="button" class="btn btn-ghost btn-sm" id="accountLogoutBtn" style="color:var(--rose-ink)">Logout</button>
          </div>
        </div>

        <div class="card stack-md" style="margin-bottom:22px">
          ${renderAvatarBlock(avatarUrl, p.fullName || 'ST', 'Student Profile Picture', p.avatarMeta, true)}
        </div>

        ${!isEditing ? `
          <div class="card stack-md">
            <div class="row-between">
              <h3>Saved Student Details</h3>
              <span class="pill pill-mint">Role: Student</span>
            </div>
            <div class="grid-2">
              ${infoRow('Full Name', p.fullName)}
              ${infoRow('Email Address', p.email)}
              ${infoRow('Phone Number', p.phone)}
              ${infoRow('Institution', p.institution)}
              ${infoRow('Education Level', p.education)}
              ${infoRow('Field of Study', p.fieldStudy)}
              ${infoRow('Graduation Year / Term', p.graduationYear || p.yearTerm)}
              ${infoRow('Experience Level', p.experienceLevel)}
              ${infoRow('Preferred Career Domain', p.preferredDomain)}
              ${infoRow('Weekly Learning Time', `${p.weeklyHours || 6} hours/week`)}
              ${infoRow('Preferred Learning Style', p.learningStyle)}
              ${infoRow('Learning Goal', p.learningGoal)}
              ${infoRow('Placement Priorities', Array.isArray(p.placementPriorities) ? p.placementPriorities.join(', ') : '')}
              ${infoRow('GitHub URL', p.githubUrl, true)}
              ${infoRow('LinkedIn URL', p.linkedinUrl, true)}
            </div>
            <div>
              <span class="field-label" style="display:block;margin-bottom:4px">Bio / Career Goals</span>
              <p class="muted" style="margin:0">${esc(p.bio || 'No bio added yet.')}</p>
            </div>
            <div class="row-between" style="padding-top:12px;border-top:1px solid var(--line)">
              <span class="muted" style="font-size:.84rem">Active skills tracked: <strong>${Object.keys(state.skills || {}).length}</strong></span>
              <div class="row-wrap">
                <button type="button" class="btn btn-light btn-sm" data-go="assessment">Edit Skills &amp; Assessment</button>
                <button type="button" class="btn btn-primary btn-sm" id="editFromSummaryBtn">Edit Profile</button>
              </div>
            </div>
          </div>
        ` : `
          <form id="studentAccountForm" class="card stack-md" novalidate>
            <div class="row-between">
              <h3>Edit Student Profile</h3>
              <span class="pill pill-brand">Editing Mode</span>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="accFullName">Full Name <span aria-hidden="true">*</span></label>
                <input id="accFullName" class="input" type="text" required value="${esc(p.fullName)}" placeholder="e.g., Ananya Rao">
              </div>
              <div class="field">
                <label for="accEmail">Email Address <span aria-hidden="true">*</span></label>
                <input id="accEmail" class="input" type="email" required value="${esc(p.email)}" placeholder="e.g., ananya@college.edu">
              </div>
              <div class="field">
                <label for="accPhone">Phone Number <span aria-hidden="true">*</span></label>
                <input id="accPhone" class="input" type="tel" required value="${esc(p.phone)}" placeholder="e.g., +91 98765 43210">
              </div>
              <div class="field">
                <label for="accInstitution">Institution</label>
                <input id="accInstitution" class="input" type="text" value="${esc(p.institution)}" placeholder="e.g., National Institute of Engineering">
              </div>
              <div class="field">
                <label for="accEducation">Education Level <span aria-hidden="true">*</span></label>
                <select id="accEducation" class="select" required>
                  <option value="">Choose education level</option>
                  ${EDUCATION_LEVELS.map((l) => `<option value="${esc(l)}" ${p.education === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="accField">Field of Study <span aria-hidden="true">*</span></label>
                <select id="accField" class="select" required>
                  <option value="">Choose field of study</option>
                  ${STUDY_FIELDS.map((f) => `<option value="${esc(f)}" ${p.fieldStudy === f ? 'selected' : ''}>${esc(f)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="accYear">Year / Semester</label>
                <input id="accYear" class="input" type="text" value="${esc(p.yearTerm)}" placeholder="e.g., 3rd Year · Sem 5">
              </div>
              <div class="field">
                <label for="accDomain">Preferred Career Domain</label>
                <select id="accDomain" class="select">
                  ${PREFERRED_DOMAINS.map((d) => `<option value="${esc(d)}" ${p.preferredDomain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="accHours">Weekly Learning Availability</label>
                <select id="accHours" class="select">
                  ${WEEKLY_HOUR_OPTIONS.map((o) => `<option value="${o.value}" ${Number(p.weeklyHours) === o.value ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="accStyle">Preferred Learning Style</label>
                <select id="accStyle" class="select">
                  ${LEARNING_STYLES.map((s) => `<option value="${esc(s)}" ${p.learningStyle === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
                </select>
              </div>
              <div class="field">
                <label for="accGithub">GitHub URL (optional)</label>
                <input id="accGithub" class="input" type="url" value="${esc(p.githubUrl)}" placeholder="https://github.com/username">
              </div>
              <div class="field">
                <label for="accLinkedin">LinkedIn URL (optional)</label>
                <input id="accLinkedin" class="input" type="url" value="${esc(p.linkedinUrl)}" placeholder="https://linkedin.com/in/username">
              </div>
            </div>
            <div class="field">
              <label for="accBio">Bio / Career Summary (optional)</label>
              <textarea id="accBio" class="textarea" rows="3" placeholder="Tell us about your interests, coursework, or goals...">${esc(p.bio)}</textarea>
            </div>
            <p class="form-error" id="accountError" role="alert"></p>
            <div class="row-between">
              <button type="button" class="btn btn-light" id="cancelEditBtn2">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Profile</button>
            </div>
          </form>
        `}
      </section>
    `;

    bindAvatarEvents('student_avatar', (meta) => store.updateProfile({ avatarMeta: meta }));
    bindCommonEvents();

    container.querySelector('#studentAccountForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#accountError');
      const fullName = container.querySelector('#accFullName').value.trim();
      const email = container.querySelector('#accEmail').value.trim();
      const phone = container.querySelector('#accPhone').value.trim();
      const education = container.querySelector('#accEducation').value;
      const fieldStudy = container.querySelector('#accField').value;
      const githubUrl = container.querySelector('#accGithub').value.trim();
      const linkedinUrl = container.querySelector('#accLinkedin').value.trim();

      if (!fullName || fullName.length < 2) {
        err.textContent = 'Please enter your full name (at least 2 characters).';
        container.querySelector('#accFullName').focus();
        return;
      }
      if (!email || !EMAIL_RE.test(email)) {
        err.textContent = 'Please enter a valid email address.';
        container.querySelector('#accEmail').focus();
        return;
      }
      if (!phone || !isValidPhone(phone)) {
        err.textContent = 'Please enter a valid phone number (7–15 digits).';
        container.querySelector('#accPhone').focus();
        return;
      }
      if (!education || !fieldStudy) {
        err.textContent = 'Please choose your education level and field of study.';
        return;
      }
      if (githubUrl && !URL_RE.test(githubUrl)) {
        err.textContent = 'GitHub URL must start with http:// or https://.';
        container.querySelector('#accGithub').focus();
        return;
      }
      if (linkedinUrl && !URL_RE.test(linkedinUrl)) {
        err.textContent = 'LinkedIn URL must start with http:// or https://.';
        container.querySelector('#accLinkedin').focus();
        return;
      }

      err.textContent = '';
      const updated = {
        fullName,
        email,
        phone,
        institution: container.querySelector('#accInstitution').value.trim(),
        education,
        fieldStudy,
        yearTerm: container.querySelector('#accYear').value.trim(),
        preferredDomain: container.querySelector('#accDomain').value,
        weeklyHours: Number(container.querySelector('#accHours').value) || 6,
        learningStyle: container.querySelector('#accStyle').value,
        githubUrl,
        linkedinUrl,
        bio: container.querySelector('#accBio').value.trim()
      };

      const saveRes = await PathPilotAPI.saveStudentProfile(updated);
      if (!saveRes?.persisted) {
        err.textContent = saveRes?.message || 'MongoDB unavailable — profile could not be saved to the database.';
        showToast('MongoDB offline — profile not saved to database.');
        return;
      }
      store.updateProfile(updated);
      isEditing = false;
      showToast('Student account saved to MongoDB!');
      render();
    });
  }

  function renderCompanyAccount(c, logoUrl) {
    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">MY ACCOUNT · COMPANY PARTNER</span>
            <h1>${esc(c.companyName || 'Company Account')}</h1>
            <p class="muted" style="margin:6px 0 0">Manage your organization profile, recruiter contact info, and logo.</p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="company-dashboard">Company Dashboard →</button>
            ${!isEditing
              ? `<button type="button" class="btn btn-primary btn-sm" id="enterEditBtn">Edit Profile</button>`
              : `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>`}
            <button type="button" class="btn btn-ghost btn-sm" id="accountLogoutBtn" style="color:var(--rose-ink)">Logout</button>
          </div>
        </div>

        <div class="card stack-md" style="margin-bottom:22px">
          ${renderAvatarBlock(logoUrl, c.companyName || 'CO', 'Company Logo / Profile Image', c.logoMeta, true)}
        </div>

        ${!isEditing ? `
          <div class="card stack-md">
            <div class="row-between">
              <h3>Organization Details</h3>
              <span class="pill pill-sky">Role: Company</span>
            </div>
            <div class="grid-2">
              ${infoRow('Company Name', c.companyName)}
              ${infoRow('Contact Person', c.contactName)}
              ${infoRow('Work Email', c.workEmail)}
              ${infoRow('Phone Number', c.phone)}
              ${infoRow('Industry / Sector', c.industry)}
              ${infoRow('Company Website', c.websiteUrl, true)}
            </div>
            <div>
              <span class="field-label" style="display:block;margin-bottom:4px">Company Description</span>
              <p class="muted" style="margin:0">${esc(c.description || 'No description added.')}</p>
            </div>
            <div class="row-between" style="padding-top:12px;border-top:1px solid var(--line)">
              <span class="muted" style="font-size:.82rem">Only your own company account and postings can be edited by this role.</span>
              <button type="button" class="btn btn-primary btn-sm" id="editFromSummaryBtn">Edit Profile</button>
            </div>
          </div>
        ` : `
          <form id="companyAccountForm" class="card stack-md" novalidate>
            <div class="row-between">
              <h3>Edit Company Profile</h3>
              <span class="pill pill-brand">Editing Mode</span>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="compName">Company Name <span aria-hidden="true">*</span></label>
                <input id="compName" class="input" type="text" required value="${esc(c.companyName)}">
              </div>
              <div class="field">
                <label for="compContact">Contact Person's Name <span aria-hidden="true">*</span></label>
                <input id="compContact" class="input" type="text" required value="${esc(c.contactName)}">
              </div>
              <div class="field">
                <label for="compEmail">Work Email <span aria-hidden="true">*</span></label>
                <input id="compEmail" class="input" type="email" required value="${esc(c.workEmail)}">
              </div>
              <div class="field">
                <label for="compPhone">Phone Number <span aria-hidden="true">*</span></label>
                <input id="compPhone" class="input" type="tel" required value="${esc(c.phone)}">
              </div>
              <div class="field">
                <label for="compIndustry">Industry / Sector</label>
                <input id="compIndustry" class="input" type="text" value="${esc(c.industry)}" placeholder="e.g., Cloud Software">
              </div>
              <div class="field">
                <label for="compWebsite">Company Website (optional)</label>
                <input id="compWebsite" class="input" type="url" value="${esc(c.websiteUrl)}" placeholder="https://company.example">
              </div>
            </div>
            <div class="field">
              <label for="compDesc">Company Description</label>
              <textarea id="compDesc" class="textarea" rows="3">${esc(c.description)}</textarea>
            </div>
            <p class="form-error" id="accountError" role="alert"></p>
            <div class="row-between">
              <button type="button" class="btn btn-light" id="cancelEditBtn2">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Profile</button>
            </div>
          </form>
        `}
      </section>
    `;

    bindAvatarEvents('company_avatar', (meta) => store.updateCompanyAccount({ logoMeta: meta }));
    bindCommonEvents();

    container.querySelector('#companyAccountForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#accountError');
      const companyName = container.querySelector('#compName').value.trim();
      const contactName = container.querySelector('#compContact').value.trim();
      const workEmail = container.querySelector('#compEmail').value.trim();
      const phone = container.querySelector('#compPhone').value.trim();
      const websiteUrl = container.querySelector('#compWebsite').value.trim();

      if (!companyName || companyName.length < 2) {
        err.textContent = 'Please enter the company name.';
        return;
      }
      if (!contactName || contactName.length < 2) {
        err.textContent = 'Please enter the contact person\'s name.';
        return;
      }
      if (!workEmail || !EMAIL_RE.test(workEmail)) {
        err.textContent = 'Please enter a valid work email address.';
        return;
      }
      if (!phone || !isValidPhone(phone)) {
        err.textContent = 'Please enter a valid phone number (7–15 digits).';
        return;
      }
      if (websiteUrl && !URL_RE.test(websiteUrl)) {
        err.textContent = 'Website URL must start with http:// or https://.';
        return;
      }

      const payload = {
        companyName,
        contactName,
        workEmail,
        phone,
        industry: container.querySelector('#compIndustry').value.trim(),
        websiteUrl,
        description: container.querySelector('#compDesc').value.trim()
      };
      store.updateCompanyAccount(payload);
      await PathPilotAPI.saveMyAccount(payload);
      isEditing = false;
      showToast('Company account updated!');
      render();
    });
  }

  function renderAdminAccount(a) {
    container.innerHTML = `
      <section class="shell view-section">
        <div class="view-header">
          <div>
            <span class="eyebrow">MY ACCOUNT · ADMINISTRATOR</span>
            <h1>${esc(a.displayName)}</h1>
            <p class="muted" style="margin:6px 0 0">Administrator identity and governance scope. Sensitive credentials are never displayed or stored in client state.</p>
          </div>
          <div class="row-wrap">
            <button type="button" class="btn btn-light btn-sm" data-go="admin-dashboard">Admin Dashboard →</button>
            ${!isEditing
              ? `<button type="button" class="btn btn-primary btn-sm" id="enterEditBtn">Edit Account</button>`
              : `<button type="button" class="btn btn-ghost btn-sm" id="cancelEditBtn">Cancel</button>`}
            <button type="button" class="btn btn-ghost btn-sm" id="accountLogoutBtn" style="color:var(--rose-ink)">Logout</button>
          </div>
        </div>

        ${!isEditing ? `
          <div class="card stack-md">
            <div class="row-between">
              <h3>Administrator Account Details</h3>
              <span class="pill pill-amber">Role: Administrator (Demo)</span>
            </div>
            <div class="grid-2">
              ${infoRow('Display Name', a.displayName)}
              ${infoRow('Operations Email', a.workEmail)}
              ${infoRow('Department', a.department)}
              ${infoRow('Privilege Scope', a.scopeLabel)}
            </div>
            <div>
              <span class="field-label" style="display:block;margin-bottom:4px">Governance Notes</span>
              <p class="muted" style="margin:0">${esc(a.notes)}</p>
            </div>
            <div class="row-between" style="padding-top:12px;border-top:1px solid var(--line)">
              <span class="muted" style="font-size:.82rem">Client-side role guard active (<code>sessionStorage</code>). Backend auth required in production.</span>
              <button type="button" class="btn btn-primary btn-sm" id="editFromSummaryBtn">Edit Account</button>
            </div>
          </div>
        ` : `
          <form id="adminAccountForm" class="card stack-md" novalidate>
            <h3>Edit Administrator Account</h3>
            <div class="grid-2">
              <div class="field">
                <label for="admName">Display Name <span aria-hidden="true">*</span></label>
                <input id="admName" class="input" type="text" required value="${esc(a.displayName)}">
              </div>
              <div class="field">
                <label for="admEmail">Operations Email <span aria-hidden="true">*</span></label>
                <input id="admEmail" class="input" type="email" required value="${esc(a.workEmail)}">
              </div>
              <div class="field">
                <label for="admDept">Department</label>
                <input id="admDept" class="input" type="text" value="${esc(a.department)}">
              </div>
              <div class="field">
                <label for="admScope">Privilege Scope</label>
                <input id="admScope" class="input" type="text" value="${esc(a.scopeLabel)}" readonly>
              </div>
            </div>
            <div class="field">
              <label for="admNotes">Governance Notes</label>
              <textarea id="admNotes" class="textarea" rows="3">${esc(a.notes)}</textarea>
            </div>
            <p class="form-error" id="accountError" role="alert"></p>
            <div class="row-between">
              <button type="button" class="btn btn-light" id="cancelEditBtn2">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Account</button>
            </div>
          </form>
        `}
      </section>
    `;

    bindCommonEvents();

    container.querySelector('#adminAccountForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const err = container.querySelector('#accountError');
      const displayName = container.querySelector('#admName').value.trim();
      const workEmail = container.querySelector('#admEmail').value.trim();

      if (!displayName || displayName.length < 2) {
        err.textContent = 'Please enter an administrator display name.';
        return;
      }
      if (!workEmail || !EMAIL_RE.test(workEmail)) {
        err.textContent = 'Please enter a valid operations email address.';
        return;
      }

      const payload = {
        displayName,
        workEmail,
        department: container.querySelector('#admDept').value.trim(),
        notes: container.querySelector('#admNotes').value.trim()
      };
      store.updateAdminAccount(payload);
      await PathPilotAPI.saveMyAccount(payload);
      isEditing = false;
      showToast('Administrator account updated.');
      render();
    });
  }

  function infoRow(label, value, isLink = false) {
    const clean = (value || '').trim();
    const content = !clean
      ? `<span class="muted">Not provided</span>`
      : isLink
        ? `<a href="${esc(clean)}" target="_blank" rel="noopener noreferrer" style="color:var(--brand);text-decoration:underline;word-break:break-all">${esc(clean)}</a>`
        : `<strong>${esc(clean)}</strong>`;
    return `
      <div style="padding:12px 14px;border-radius:12px;background:var(--paper);border:1px solid var(--line)">
        <small class="muted" style="display:block;font-size:.76rem;margin-bottom:3px">${esc(label)}</small>
        ${content}
      </div>
    `;
  }

  function bindAvatarEvents(storageKey, onMetaSaved) {
    const fileInput = container.querySelector('#avatarFileInput');
    const err = container.querySelector('#avatarError');

    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!ALLOWED_IMG_TYPES.has(file.type)) {
        err.textContent = 'Unsupported image format. Please choose PNG, JPG, or WebP.';
        fileInput.value = '';
        return;
      }
      if (file.size > MAX_IMG_BYTES) {
        err.textContent = 'Image exceeds 2 MB limit. Please upload a smaller image.';
        fileInput.value = '';
        return;
      }
      err.textContent = '';
      const meta = await saveBinaryFile(storageKey, file, { name: file.name, type: file.type, size: file.size });
      onMetaSaved(meta);
      showToast('Profile picture updated!');
      render();
    });

    container.querySelector('#removeAvatarBtn')?.addEventListener('click', async () => {
      await deleteBinaryFile(storageKey);
      onMetaSaved(null);
      showToast('Profile picture removed.');
      render();
    });
  }

  function bindCommonEvents() {
    container.querySelector('#enterEditBtn')?.addEventListener('click', () => {
      isEditing = true;
      render();
    });
    container.querySelector('#editFromSummaryBtn')?.addEventListener('click', () => {
      isEditing = true;
      render();
    });
    container.querySelector('#cancelEditBtn')?.addEventListener('click', () => {
      isEditing = false;
      render();
    });
    container.querySelector('#cancelEditBtn2')?.addEventListener('click', () => {
      isEditing = false;
      render();
    });
    container.querySelector('#accountLogoutBtn')?.addEventListener('click', () => {
      triggerLogout?.();
    });
    container.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.go));
    });
  }

  await render();
}
