/* Unified Persistence Layer (MySQL Primary + Explicit Dev JSON Fallback) */

const fs = require("fs");
const path = require("path");
const { pool, testConnection } = require("../config/db");
const { hashPassword } = require("../middleware/auth");

const DEV_STORE_PATH = process.env.BACKEND_DEV_STORE || path.join(__dirname, "../../data/dev-store.json");

let storageMode = "uninitialized";
let mysqlLastError = null;
let memoryState = null;

function createSeedState() {
  const demoUsers = [
    {
      id: "demo-student-1",
      role: "student",
      email: "student@pathpilot.demo",
      passwordHash: hashPassword(process.env.DEMO_STUDENT_PASSWORD || "student@1234"),
      fullName: "Student Explorer",
      createdAt: new Date().toISOString()
    },
    {
      id: "demo-company-1",
      role: "company",
      email: "company@pathpilot.demo",
      passwordHash: hashPassword(process.env.DEMO_COMPANY_PASSWORD || "company@1234"),
      fullName: "NovaTech Labs",
      createdAt: new Date().toISOString()
    },
    {
      id: "demo-admin-1",
      role: "admin",
      email: "admin@pathpilot.demo",
      passwordHash: hashPassword(process.env.DEMO_ADMIN_PASSWORD || "admin@1234"),
      fullName: "Platform Administrator",
      createdAt: new Date().toISOString()
    }
  ];

  return {
    legacyProfiles: [],
    users: demoUsers,
    studentProfiles: {
      "demo-student-1": {
        fullName: "",
        email: "student@pathpilot.demo",
        phone: "",
        institution: "",
        education: "",
        fieldStudy: "",
        yearTerm: "",
        preferredDomain: "Still Exploring",
        weeklyHours: 6,
        learningStyle: "Project-first (build & learn)",
        githubUrl: "",
        linkedinUrl: "",
        bio: ""
      }
    },
    companyAccounts: {
      "demo-company-1": {
        companyName: "NovaTech Labs (Demo Partner)",
        contactName: "Kavya Mehta",
        workEmail: "talent@novatech-demo.com",
        phone: "+91 80000 20202",
        industry: "Software & Cloud Products",
        websiteUrl: "https://novatech-demo.example",
        description: "Demo industry partner offering student internships and project mentorship tracks."
      }
    },
    adminAccounts: {
      "demo-admin-1": {
        displayName: "Platform Administrator",
        workEmail: "admin.ops@pathpilot-demo.edu",
        department: "IGNITRON Ecosystem Operations",
        scopeLabel: "Platform-Wide Taxonomy & Role Governance (Demo)",
        notes: "Server-backed administrator account. Credentials are stored hashed and never returned in API responses."
      }
    },
    assessments: {},
    progressStates: {},
    companyPostings: [
      {
        id: "post-1",
        ownerUserId: "demo-company-1",
        title: "Frontend Engineering Intern (Demo)",
        domain: "Software & Cloud",
        workMode: "Hybrid",
        requiredSkills: ["HTML & CSS", "JavaScript (ES6+)", "Git & Version Control"],
        status: "Approved"
      },
      {
        id: "post-2",
        ownerUserId: "demo-company-1",
        title: "Data Analytics Trainee (Demo)",
        domain: "Data & AI",
        workMode: "Remote",
        requiredSkills: ["SQL & Databases", "Data Visualization", "Excel / Spreadsheets"],
        status: "Pending Review"
      }
    ],
    platformSkills: [],
    careerOverrides: {}
  };
}

function loadDevStore() {
  if (memoryState) return memoryState;
  try {
    if (fs.existsSync(DEV_STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(DEV_STORE_PATH, "utf8"));
      memoryState = { ...createSeedState(), ...parsed };
      return memoryState;
    }
  } catch {
    // Fall back to fresh seed state
  }
  memoryState = createSeedState();
  saveDevStore();
  return memoryState;
}

function saveDevStore() {
  if (!memoryState) return;
  try {
    fs.mkdirSync(path.dirname(DEV_STORE_PATH), { recursive: true });
    fs.writeFileSync(DEV_STORE_PATH, JSON.stringify(memoryState, null, 2), "utf8");
  } catch {
    // Ignore file write errors in read-only environments
  }
}

async function seedMysqlDemoData() {
  const seed = createSeedState();
  for (const u of seed.users) {
    await pool.execute(
      `INSERT IGNORE INTO users (id, role, email, password_hash, full_name) VALUES (?, ?, ?, ?, ?)`,
      [u.id, u.role, u.email, u.passwordHash, u.fullName]
    );
  }
  const sp = seed.studentProfiles["demo-student-1"];
  await pool.execute(
    `INSERT IGNORE INTO student_profiles (user_id, full_name, email, preferred_domain, weekly_hours, learning_style) VALUES (?, ?, ?, ?, ?, ?)`,
    ["demo-student-1", sp.fullName || "Student Explorer", sp.email, sp.preferredDomain, sp.weeklyHours, sp.learningStyle]
  );
  const ca = seed.companyAccounts["demo-company-1"];
  await pool.execute(
    `INSERT IGNORE INTO company_accounts (user_id, company_name, contact_name, work_email, phone, industry, website_url, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    ["demo-company-1", ca.companyName, ca.contactName, ca.workEmail, ca.phone, ca.industry, ca.websiteUrl, ca.description]
  );
  const aa = seed.adminAccounts["demo-admin-1"];
  await pool.execute(
    `INSERT IGNORE INTO admin_accounts (user_id, display_name, work_email, department, scope_label, notes) VALUES (?, ?, ?, ?, ?, ?)`,
    ["demo-admin-1", aa.displayName, aa.workEmail, aa.department, aa.scopeLabel, aa.notes]
  );
  for (const post of seed.companyPostings) {
    await pool.execute(
      `INSERT IGNORE INTO company_postings (id, owner_user_id, title, domain, work_mode, required_skills_json, status) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [post.id, post.ownerUserId, post.title, post.domain, post.workMode, JSON.stringify(post.requiredSkills), post.status]
    );
  }
}

async function initStorage({ forceMode } = {}) {
  if (forceMode === "json-dev-fallback") {
    storageMode = "json-dev-fallback";
    loadDevStore();
    return { storageMode, mysqlConnected: false };
  }

  try {
    await testConnection();
    await seedMysqlDemoData();
    storageMode = "mysql";
    mysqlLastError = null;
    return { storageMode, mysqlConnected: true };
  } catch (error) {
    mysqlLastError = error.code || error.message;
    if (process.env.ALLOW_LOCAL_FALLBACK === "false") {
      throw error;
    }
    storageMode = "json-dev-fallback";
    loadDevStore();
    return { storageMode, mysqlConnected: false, mysqlError: mysqlLastError };
  }
}

function getStorageStatus() {
  if (storageMode === "uninitialized") {
    storageMode = "json-dev-fallback";
    loadDevStore();
  }
  return {
    storageMode,
    mysqlConnected: storageMode === "mysql",
    mysqlError: mysqlLastError
  };
}

function ensureMode() {
  if (storageMode === "uninitialized") {
    storageMode = "json-dev-fallback";
    loadDevStore();
  }
  return storageMode;
}

function parseJsonSafe(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/* ---------- Users & Auth ---------- */
async function findUserForLogin({ role, email }) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const query = email
      ? "SELECT id, role, email, password_hash AS passwordHash, full_name AS fullName FROM users WHERE email = ? LIMIT 1"
      : "SELECT id, role, email, password_hash AS passwordHash, full_name AS fullName FROM users WHERE role = ? ORDER BY created_at ASC LIMIT 1";
    const [rows] = await pool.execute(query, [email ? email.toLowerCase().trim() : role]);
    return rows[0] || null;
  }

  const db = loadDevStore();
  if (email) {
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase().trim()) || null;
  }
  return db.users.find((u) => u.role === role) || null;
}

async function findUserById(userId) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute(
      "SELECT id, role, email, full_name AS fullName, created_at AS createdAt FROM users WHERE id = ? LIMIT 1",
      [userId]
    );
    return rows[0] || null;
  }
  const db = loadDevStore();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

async function createUser({ role, email, passwordHash, fullName, companyName }) {
  const mode = ensureMode();
  const cleanEmail = email.toLowerCase().trim();
  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  if (mode === "mysql") {
    const [existing] = await pool.execute("SELECT id FROM users WHERE email = ? LIMIT 1", [cleanEmail]);
    if (existing.length) {
      const err = new Error("Email already registered");
      err.code = "ER_DUP_ENTRY";
      throw err;
    }
    await pool.execute(
      "INSERT INTO users (id, role, email, password_hash, full_name) VALUES (?, ?, ?, ?, ?)",
      [id, role, cleanEmail, passwordHash, fullName]
    );
    if (role === "student") {
      await pool.execute(
        "INSERT INTO student_profiles (user_id, full_name, email) VALUES (?, ?, ?)",
        [id, fullName, cleanEmail]
      );
    } else if (role === "company") {
      await pool.execute(
        "INSERT INTO company_accounts (user_id, company_name, contact_name, work_email) VALUES (?, ?, ?, ?)",
        [id, companyName || fullName, fullName, cleanEmail]
      );
    }
    return { id, role, email: cleanEmail, fullName };
  }

  const db = loadDevStore();
  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    const err = new Error("Email already registered");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }
  const user = { id, role, email: cleanEmail, passwordHash, fullName, createdAt: new Date().toISOString() };
  db.users.push(user);
  if (role === "student") {
    db.studentProfiles[id] = {
      fullName,
      email: cleanEmail,
      phone: "",
      institution: "",
      education: "",
      fieldStudy: "",
      yearTerm: "",
      preferredDomain: "Still Exploring",
      weeklyHours: 6,
      learningStyle: "Project-first (build & learn)",
      githubUrl: "",
      linkedinUrl: "",
      bio: ""
    };
  } else if (role === "company") {
    db.companyAccounts[id] = {
      companyName: companyName || fullName,
      contactName: fullName,
      workEmail: cleanEmail,
      phone: "",
      industry: "",
      websiteUrl: "",
      description: ""
    };
  }
  saveDevStore();
  return { id, role, email: cleanEmail, fullName };
}

/* ---------- Role Accounts ---------- */
async function getAccountForUser(user) {
  const mode = ensureMode();
  if (mode === "mysql") {
    if (user.role === "student") {
      const [rows] = await pool.execute("SELECT * FROM student_profiles WHERE user_id = ? LIMIT 1", [user.id]);
      const r = rows[0];
      if (!r) return null;
      return {
        fullName: r.full_name || "",
        email: r.email || user.email,
        phone: r.phone || "",
        institution: r.institution || "",
        education: r.education || "",
        fieldStudy: r.field_study || "",
        yearTerm: r.year_term || "",
        preferredDomain: r.preferred_domain || "Still Exploring",
        weeklyHours: Number(r.weekly_hours || 6),
        learningStyle: r.learning_style || "Project-first (build & learn)",
        githubUrl: r.github_url || "",
        linkedinUrl: r.linkedin_url || "",
        bio: r.bio || ""
      };
    }
    if (user.role === "company") {
      const [rows] = await pool.execute("SELECT * FROM company_accounts WHERE user_id = ? LIMIT 1", [user.id]);
      const r = rows[0];
      if (!r) return null;
      return {
        companyName: r.company_name || "",
        contactName: r.contact_name || "",
        workEmail: r.work_email || user.email,
        phone: r.phone || "",
        industry: r.industry || "",
        websiteUrl: r.website_url || "",
        description: r.description || ""
      };
    }
    const [rows] = await pool.execute("SELECT * FROM admin_accounts WHERE user_id = ? LIMIT 1", [user.id]);
    const r = rows[0];
    if (!r) return null;
    return {
      displayName: r.display_name || "",
      workEmail: r.work_email || user.email,
      department: r.department || "",
      scopeLabel: r.scope_label || "",
      notes: r.notes || ""
    };
  }

  const db = loadDevStore();
  if (user.role === "student") return db.studentProfiles[user.id] || null;
  if (user.role === "company") return db.companyAccounts[user.id] || null;
  return db.adminAccounts[user.id] || null;
}

async function saveAccountForUser(user, data) {
  const mode = ensureMode();
  if (mode === "mysql") {
    if (user.role === "student") {
      await pool.execute(
        `INSERT INTO student_profiles
          (user_id, full_name, email, phone, institution, education, field_study, year_term, preferred_domain, weekly_hours, learning_style, github_url, linkedin_url, bio)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          full_name = VALUES(full_name), email = VALUES(email), phone = VALUES(phone),
          institution = VALUES(institution), education = VALUES(education), field_study = VALUES(field_study),
          year_term = VALUES(year_term), preferred_domain = VALUES(preferred_domain), weekly_hours = VALUES(weekly_hours),
          learning_style = VALUES(learning_style), github_url = VALUES(github_url), linkedin_url = VALUES(linkedin_url), bio = VALUES(bio)`,
        [
          user.id,
          data.fullName || "",
          data.email || user.email,
          data.phone || "",
          data.institution || "",
          data.education || "",
          data.fieldStudy || "",
          data.yearTerm || "",
          data.preferredDomain || "Still Exploring",
          Number(data.weeklyHours || 6),
          data.learningStyle || "Project-first (build & learn)",
          data.githubUrl || "",
          data.linkedinUrl || "",
          data.bio || ""
        ]
      );
      return getAccountForUser(user);
    }
    if (user.role === "company") {
      await pool.execute(
        `INSERT INTO company_accounts (user_id, company_name, contact_name, work_email, phone, industry, website_url, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
          company_name = VALUES(company_name), contact_name = VALUES(contact_name), work_email = VALUES(work_email),
          phone = VALUES(phone), industry = VALUES(industry), website_url = VALUES(website_url), description = VALUES(description)`,
        [
          user.id,
          data.companyName || "",
          data.contactName || "",
          data.workEmail || user.email,
          data.phone || "",
          data.industry || "",
          data.websiteUrl || "",
          data.description || ""
        ]
      );
      return getAccountForUser(user);
    }
    await pool.execute(
      `INSERT INTO admin_accounts (user_id, display_name, work_email, department, scope_label, notes)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        display_name = VALUES(display_name), work_email = VALUES(work_email), department = VALUES(department),
        notes = VALUES(notes)`,
      [
        user.id,
        data.displayName || "",
        data.workEmail || user.email,
        data.department || "",
        data.scopeLabel || "Platform-Wide Taxonomy & Role Governance (Demo)",
        data.notes || ""
      ]
    );
    return getAccountForUser(user);
  }

  const db = loadDevStore();
  if (user.role === "student") {
    db.studentProfiles[user.id] = { ...(db.studentProfiles[user.id] || {}), ...data };
    saveDevStore();
    return db.studentProfiles[user.id];
  }
  if (user.role === "company") {
    db.companyAccounts[user.id] = { ...(db.companyAccounts[user.id] || {}), ...data };
    saveDevStore();
    return db.companyAccounts[user.id];
  }
  db.adminAccounts[user.id] = { ...(db.adminAccounts[user.id] || {}), ...data };
  saveDevStore();
  return db.adminAccounts[user.id];
}

/* ---------- Assessments & Progress ---------- */
async function getAssessment(userId) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT * FROM assessments WHERE user_id = ? LIMIT 1", [userId]);
    const r = rows[0];
    if (!r) return null;
    return {
      education: r.education || "",
      fieldStudy: r.field_study || "",
      preferredDomain: r.preferred_domain || "Still Exploring",
      interests: parseJsonSafe(r.interests_json, []),
      skills: parseJsonSafe(r.skills_json, {}),
      workStyle: parseJsonSafe(r.work_style_json, {}),
      weeklyHours: Number(r.weekly_hours || 6),
      learningStyle: r.learning_style || "",
      completed: Boolean(r.completed)
    };
  }
  const db = loadDevStore();
  return db.assessments[userId] || null;
}

async function saveAssessment(userId, payload) {
  const mode = ensureMode();
  const normalized = {
    education: payload.education || "",
    fieldStudy: payload.fieldStudy || "",
    preferredDomain: payload.preferredDomain || "Still Exploring",
    interests: Array.isArray(payload.interests) ? payload.interests : [],
    skills: payload.skills && typeof payload.skills === "object" ? payload.skills : {},
    workStyle: payload.workStyle && typeof payload.workStyle === "object" ? payload.workStyle : {},
    weeklyHours: Number(payload.weeklyHours || 6),
    learningStyle: payload.learningStyle || "Project-first (build & learn)",
    completed: Boolean(payload.completed ?? true)
  };

  if (mode === "mysql") {
    await pool.execute(
      `INSERT INTO assessments
        (user_id, education, field_study, preferred_domain, interests_json, skills_json, work_style_json, weekly_hours, learning_style, completed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        education = VALUES(education), field_study = VALUES(field_study), preferred_domain = VALUES(preferred_domain),
        interests_json = VALUES(interests_json), skills_json = VALUES(skills_json), work_style_json = VALUES(work_style_json),
        weekly_hours = VALUES(weekly_hours), learning_style = VALUES(learning_style), completed = VALUES(completed)`,
      [
        userId,
        normalized.education,
        normalized.fieldStudy,
        normalized.preferredDomain,
        JSON.stringify(normalized.interests),
        JSON.stringify(normalized.skills),
        JSON.stringify(normalized.workStyle),
        normalized.weeklyHours,
        normalized.learningStyle,
        normalized.completed ? 1 : 0
      ]
    );
    return getAssessment(userId);
  }

  const db = loadDevStore();
  db.assessments[userId] = normalized;
  saveDevStore();
  return normalized;
}

async function getProgressState(userId) {
  const mode = ensureMode();
  const defaultProgress = {
    targetCareerId: "fullstack-dev",
    compareCareerIds: ["fullstack-dev", "ai-app-engineer", "data-scientist"],
    completedMilestones: [],
    studyLogs: []
  };

  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT * FROM progress_states WHERE user_id = ? LIMIT 1", [userId]);
    const r = rows[0];
    if (!r) return defaultProgress;
    return {
      targetCareerId: r.target_career_id || "fullstack-dev",
      compareCareerIds: parseJsonSafe(r.compare_career_ids_json, defaultProgress.compareCareerIds),
      completedMilestones: parseJsonSafe(r.completed_milestones_json, []),
      studyLogs: parseJsonSafe(r.study_logs_json, [])
    };
  }

  const db = loadDevStore();
  return db.progressStates[userId] || defaultProgress;
}

async function saveProgressState(userId, patch) {
  const current = await getProgressState(userId);
  const next = {
    targetCareerId: patch.targetCareerId ?? current.targetCareerId,
    compareCareerIds: Array.isArray(patch.compareCareerIds) ? patch.compareCareerIds : current.compareCareerIds,
    completedMilestones: Array.isArray(patch.completedMilestones) ? patch.completedMilestones : current.completedMilestones,
    studyLogs: Array.isArray(patch.studyLogs) ? patch.studyLogs : current.studyLogs
  };

  const mode = ensureMode();
  if (mode === "mysql") {
    await pool.execute(
      `INSERT INTO progress_states
        (user_id, target_career_id, compare_career_ids_json, completed_milestones_json, study_logs_json)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        target_career_id = VALUES(target_career_id),
        compare_career_ids_json = VALUES(compare_career_ids_json),
        completed_milestones_json = VALUES(completed_milestones_json),
        study_logs_json = VALUES(study_logs_json)`,
      [
        userId,
        next.targetCareerId,
        JSON.stringify(next.compareCareerIds),
        JSON.stringify(next.completedMilestones),
        JSON.stringify(next.studyLogs)
      ]
    );
    return getProgressState(userId);
  }

  const db = loadDevStore();
  db.progressStates[userId] = next;
  saveDevStore();
  return next;
}

/* ---------- Company Postings & Admin Governance ---------- */
async function listCompanyPostings() {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT * FROM company_postings ORDER BY created_at DESC");
    return rows.map((r) => ({
      id: r.id,
      ownerUserId: r.owner_user_id,
      title: r.title,
      domain: r.domain,
      workMode: r.work_mode,
      requiredSkills: parseJsonSafe(r.required_skills_json, []),
      status: r.status
    }));
  }
  return loadDevStore().companyPostings;
}

async function createCompanyPosting({ ownerUserId, title, domain, workMode, requiredSkills }) {
  const mode = ensureMode();
  const post = {
    id: `post-${Date.now()}`,
    ownerUserId,
    title,
    domain,
    workMode,
    requiredSkills,
    status: "Pending Review"
  };

  if (mode === "mysql") {
    await pool.execute(
      `INSERT INTO company_postings (id, owner_user_id, title, domain, work_mode, required_skills_json, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [post.id, post.ownerUserId, post.title, post.domain, post.workMode, JSON.stringify(post.requiredSkills), post.status]
    );
    return post;
  }

  const db = loadDevStore();
  db.companyPostings.unshift(post);
  saveDevStore();
  return post;
}

async function deleteCompanyPosting(id, requester) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT id, owner_user_id AS ownerUserId FROM company_postings WHERE id = ? LIMIT 1", [id]);
    const row = rows[0];
    if (!row) return { found: false };
    if (requester.role !== "admin" && row.ownerUserId && row.ownerUserId !== requester.id) {
      return { found: true, forbidden: true };
    }
    await pool.execute("DELETE FROM company_postings WHERE id = ?", [id]);
    return { found: true };
  }

  const db = loadDevStore();
  const item = db.companyPostings.find((p) => p.id === id);
  if (!item) return { found: false };
  if (requester.role !== "admin" && item.ownerUserId && item.ownerUserId !== requester.id) {
    return { found: true, forbidden: true };
  }
  db.companyPostings = db.companyPostings.filter((p) => p.id !== id);
  saveDevStore();
  return { found: true };
}

async function updatePostingStatus(id, status) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [res] = await pool.execute("UPDATE company_postings SET status = ? WHERE id = ?", [status, id]);
    return res.affectedRows > 0;
  }
  const db = loadDevStore();
  const item = db.companyPostings.find((p) => p.id === id);
  if (!item) return false;
  item.status = status;
  saveDevStore();
  return true;
}

async function listPlatformSkills() {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT id, name, category FROM platform_skills ORDER BY created_at ASC");
    return rows;
  }
  return loadDevStore().platformSkills;
}

async function addPlatformSkill(skill, createdBy) {
  const mode = ensureMode();
  if (mode === "mysql") {
    await pool.execute("INSERT INTO platform_skills (id, name, category, created_by) VALUES (?, ?, ?, ?)", [
      skill.id,
      skill.name,
      skill.category,
      createdBy
    ]);
    return skill;
  }
  const db = loadDevStore();
  if (db.platformSkills.some((s) => s.id === skill.id)) {
    const err = new Error("Skill already exists");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }
  db.platformSkills.push(skill);
  saveDevStore();
  return skill;
}

async function removePlatformSkill(skillId) {
  const mode = ensureMode();
  if (mode === "mysql") {
    await pool.execute("DELETE FROM platform_skills WHERE id = ?", [skillId]);
    return true;
  }
  const db = loadDevStore();
  db.platformSkills = db.platformSkills.filter((s) => s.id !== skillId);
  saveDevStore();
  return true;
}

async function getCareerOverrides() {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [rows] = await pool.execute("SELECT career_id, outlook_label FROM career_overrides");
    const out = {};
    for (const r of rows) out[r.career_id] = r.outlook_label;
    return out;
  }
  return loadDevStore().careerOverrides;
}

async function setCareerOverride(careerId, outlookLabel) {
  const mode = ensureMode();
  if (mode === "mysql") {
    await pool.execute(
      `INSERT INTO career_overrides (career_id, outlook_label) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE outlook_label = VALUES(outlook_label)`,
      [careerId, outlookLabel]
    );
    return getCareerOverrides();
  }
  const db = loadDevStore();
  db.careerOverrides[careerId] = outlookLabel;
  saveDevStore();
  return db.careerOverrides;
}

/* ---------- Legacy /api/profiles Compatibility ---------- */
async function createLegacyProfile({ full_name, email, education, interests }) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [result] = await pool.execute(
      `INSERT INTO profiles (full_name, email, education, interests) VALUES (?, ?, ?, ?)`,
      [full_name, email, education || null, interests || null]
    );
    return result.insertId;
  }
  const db = loadDevStore();
  if (db.legacyProfiles.some((p) => p.email.toLowerCase() === email.toLowerCase())) {
    const err = new Error("Email already exists");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }
  const nextId = db.legacyProfiles.length + 1;
  db.legacyProfiles.unshift({
    id: nextId,
    full_name,
    email,
    education: education || null,
    interests: interests || null,
    created_at: new Date().toISOString()
  });
  saveDevStore();
  return nextId;
}

async function getLegacyProfiles() {
  const mode = ensureMode();
  if (mode === "mysql") {
    const [profiles] = await pool.execute("SELECT * FROM profiles ORDER BY id DESC");
    return profiles;
  }
  return loadDevStore().legacyProfiles;
}

/* ---------- Visualization Summary Helper ---------- */
async function getLatestStudentSnapshot(userId = null) {
  const mode = ensureMode();
  if (mode === "mysql") {
    const uid = userId || "demo-student-1";
    const [sRows] = await pool.execute("SELECT * FROM student_profiles WHERE user_id = ? LIMIT 1", [uid]);
    const [aRows] = await pool.execute("SELECT * FROM assessments WHERE user_id = ? LIMIT 1", [uid]);
    const [pRows] = await pool.execute("SELECT * FROM progress_states WHERE user_id = ? LIMIT 1", [uid]);
    return {
      profile: sRows[0]
        ? {
            fullName: sRows[0].full_name,
            education: sRows[0].education,
            fieldStudy: sRows[0].field_study,
            preferredDomain: sRows[0].preferred_domain,
            weeklyHours: Number(sRows[0].weekly_hours || 6)
          }
        : null,
      assessment: aRows[0]
        ? {
            education: aRows[0].education,
            fieldStudy: aRows[0].field_study,
            interests: parseJsonSafe(aRows[0].interests_json, []),
            skills: parseJsonSafe(aRows[0].skills_json, {}),
            workStyle: parseJsonSafe(aRows[0].work_style_json, {})
          }
        : null,
      progress: pRows[0]
        ? {
            targetCareerId: pRows[0].target_career_id,
            completedMilestones: parseJsonSafe(pRows[0].completed_milestones_json, []),
            studyLogs: parseJsonSafe(pRows[0].study_logs_json, [])
          }
        : null
    };
  }

  const db = loadDevStore();
  const uid = userId || Object.keys(db.assessments)[0] || "demo-student-1";
  return {
    profile: db.studentProfiles[uid] || null,
    assessment: db.assessments[uid] || null,
    progress: db.progressStates[uid] || null
  };
}

module.exports = {
  initStorage,
  getStorageStatus,
  findUserForLogin,
  findUserById,
  createUser,
  getAccountForUser,
  saveAccountForUser,
  getAssessment,
  saveAssessment,
  getProgressState,
  saveProgressState,
  listCompanyPostings,
  createCompanyPosting,
  deleteCompanyPosting,
  updatePostingStatus,
  listPlatformSkills,
  addPlatformSkill,
  removePlatformSkill,
  getCareerOverrides,
  setCareerOverride,
  createLegacyProfile,
  getLegacyProfiles,
  getLatestStudentSnapshot
};
