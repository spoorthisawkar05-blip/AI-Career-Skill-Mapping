/* MongoDB-Only Persistence Service (No MySQL, No Fake File Persistence) */

const { connectMongo, getDb, getMongoError, isMongoConnected } = require("../config/db");
const { hashPassword } = require("../middleware/auth");

let testDbAdapter = null;

class DbUnavailableError extends Error {
  constructor(message = "MongoDB is not connected. Real database persistence is unavailable.") {
    super(message);
    this.name = "DbUnavailableError";
    this.code = "DB_UNAVAILABLE";
    this.statusCode = 503;
  }
}

function createDemoSeedData() {
  return {
    users: [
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
    ],
    companyPostings: [
      {
        id: "post-1",
        ownerUserId: "demo-company-1",
        title: "Frontend Engineering Intern (Demo)",
        companyName: "NovaTech Labs (Demo Partner)",
        domain: "Software & Cloud",
        workMode: "Hybrid",
        stipendNote: "Illustrative Demo Track",
        requiredSkills: ["HTML & CSS", "JavaScript (ES6+)", "Git & Version Control"],
        status: "Approved"
      },
      {
        id: "post-2",
        ownerUserId: "demo-company-1",
        title: "Data Analytics Trainee (Demo)",
        companyName: "NovaTech Labs (Demo Partner)",
        domain: "Data & AI",
        workMode: "Remote",
        stipendNote: "Illustrative Demo Track",
        requiredSkills: ["SQL & Databases", "Data Visualization", "Excel / Spreadsheets"],
        status: "Approved"
      },
      {
        id: "post-3",
        ownerUserId: "demo-company-1",
        title: "AI Application Trainee (Demo)",
        companyName: "NovaTech Labs (Demo Partner)",
        domain: "Data & AI",
        workMode: "On-site",
        stipendNote: "Illustrative Demo Track",
        requiredSkills: ["Python", "REST APIs & Backend", "Machine Learning"],
        status: "Pending Review"
      }
    ],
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
    }
  };
}

let cachedDemoSeed = null;
function getDemoSeed() {
  if (!cachedDemoSeed) cachedDemoSeed = createDemoSeedData();
  return cachedDemoSeed;
}

function activeDb() {
  if (testDbAdapter) return testDbAdapter;
  return getDb();
}

function requireLiveDb() {
  const db = activeDb();
  if (!db) throw new DbUnavailableError();
  return db;
}

function __setTestDbAdapter(adapter) {
  testDbAdapter = adapter;
}

async function seedMongoDemoData(db) {
  const seed = getDemoSeed();
  const usersCol = db.collection("users");
  for (const u of seed.users) {
    await usersCol.updateOne({ id: u.id }, { $setOnInsert: u }, { upsert: true });
  }
  await db.collection("student_profiles").updateOne(
    { userId: "demo-student-1" },
    {
      $setOnInsert: {
        userId: "demo-student-1",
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
    { upsert: true }
  );
  await db.collection("company_accounts").updateOne(
    { userId: "demo-company-1" },
    { $setOnInsert: { userId: "demo-company-1", ...seed.companyAccounts["demo-company-1"] } },
    { upsert: true }
  );
  await db.collection("admin_accounts").updateOne(
    { userId: "demo-admin-1" },
    { $setOnInsert: { userId: "demo-admin-1", ...seed.adminAccounts["demo-admin-1"] } },
    { upsert: true }
  );
  const postingsCol = db.collection("company_postings");
  for (const post of seed.companyPostings) {
    await postingsCol.updateOne({ id: post.id }, { $setOnInsert: post }, { upsert: true });
  }
}

async function initStorage() {
  if (testDbAdapter) {
    return { storageMode: "mongodb-test", mongodbConnected: true };
  }
  const probe = await connectMongo();
  if (probe.connected && probe.db) {
    await seedMongoDemoData(probe.db);
    return { storageMode: "mongodb", mongodbConnected: true };
  }
  return {
    storageMode: "mongodb-unavailable",
    mongodbConnected: false,
    mongoError: probe.error || "MongoDB connection failed"
  };
}

function getStorageStatus() {
  if (testDbAdapter) {
    return { storageMode: "mongodb-test", mongodbConnected: true, mongoError: null };
  }
  const connected = isMongoConnected();
  return {
    storageMode: connected ? "mongodb" : "mongodb-unavailable",
    mongodbConnected: connected,
    mongoError: getMongoError()
  };
}

/* ---------- Users & Auth ---------- */
async function findUserForLogin({ role, email }) {
  const db = activeDb();
  if (db) {
    const query = email ? { email: email.toLowerCase().trim() } : { role };
    const doc = await db.collection("users").findOne(query, { projection: { _id: 0 } });
    if (doc) return doc;
  }

  // When MongoDB is offline, allow built-in demo role login ONLY (never fake custom user persistence)
  if (!email && role) {
    const demo = getDemoSeed().users.find((u) => u.role === role);
    if (demo) return { ...demo, isDemoFallbackUser: true };
  }
  return null;
}

async function findUserById(userId) {
  const db = activeDb();
  if (db) {
    return db.collection("users").findOne({ id: userId }, { projection: { _id: 0, passwordHash: 0 } });
  }
  const demo = getDemoSeed().users.find((u) => u.id === userId);
  if (!demo) return null;
  const { passwordHash, ...safeUser } = demo;
  return { ...safeUser, isDemoFallbackUser: true };
}

async function createUser({ role, email, passwordHash, fullName, companyName }) {
  const db = requireLiveDb();
  const cleanEmail = email.toLowerCase().trim();
  const existing = await db.collection("users").findOne({ email: cleanEmail });
  if (existing) {
    const err = new Error("Email already registered");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }

  const id = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const userDoc = { id, role, email: cleanEmail, passwordHash, fullName, createdAt: new Date().toISOString() };
  await db.collection("users").insertOne(userDoc);

  if (role === "student") {
    await db.collection("student_profiles").insertOne({
      userId: id,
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
    });
  } else if (role === "company") {
    await db.collection("company_accounts").insertOne({
      userId: id,
      companyName: companyName || fullName,
      contactName: fullName,
      workEmail: cleanEmail,
      phone: "",
      industry: "",
      websiteUrl: "",
      description: ""
    });
  }

  return { id, role, email: cleanEmail, fullName };
}

/* ---------- Role Accounts ---------- */
async function getAccountForUser(user) {
  const db = activeDb();
  if (!db) {
    const seed = getDemoSeed();
    if (user.role === "company") return { ...(seed.companyAccounts["demo-company-1"] || {}), isDemoData: true };
    if (user.role === "admin") return { ...(seed.adminAccounts["demo-admin-1"] || {}), isDemoData: true };
    return null;
  }

  if (user.role === "student") {
    return db.collection("student_profiles").findOne({ userId: user.id }, { projection: { _id: 0, userId: 0 } });
  }
  if (user.role === "company") {
    return db.collection("company_accounts").findOne({ userId: user.id }, { projection: { _id: 0, userId: 0 } });
  }
  return db.collection("admin_accounts").findOne({ userId: user.id }, { projection: { _id: 0, userId: 0 } });
}

async function saveAccountForUser(user, data) {
  const db = requireLiveDb();
  const clean = { ...data, updatedAt: new Date().toISOString() };
  delete clean.userId;
  delete clean._id;
  delete clean.isDemoData;

  if (user.role === "student") {
    await db.collection("student_profiles").updateOne(
      { userId: user.id },
      { $set: { userId: user.id, ...clean } },
      { upsert: true }
    );
    return getAccountForUser(user);
  }
  if (user.role === "company") {
    await db.collection("company_accounts").updateOne(
      { userId: user.id },
      { $set: { userId: user.id, ...clean } },
      { upsert: true }
    );
    return getAccountForUser(user);
  }
  await db.collection("admin_accounts").updateOne(
    { userId: user.id },
    { $set: { userId: user.id, ...clean } },
    { upsert: true }
  );
  return getAccountForUser(user);
}

/* ---------- Assessments & Progress ---------- */
async function getAssessment(userId) {
  const db = activeDb();
  if (!db) return null;
  return db.collection("assessments").findOne({ userId }, { projection: { _id: 0, userId: 0 } });
}

async function saveAssessment(userId, payload) {
  const db = requireLiveDb();
  const normalized = {
    userId,
    education: payload.education || "",
    fieldStudy: payload.fieldStudy || "",
    preferredDomain: payload.preferredDomain || "Still Exploring",
    interests: Array.isArray(payload.interests) ? payload.interests : [],
    skills: payload.skills && typeof payload.skills === "object" ? payload.skills : {},
    workStyle: payload.workStyle && typeof payload.workStyle === "object" ? payload.workStyle : {},
    weeklyHours: Number(payload.weeklyHours || 6),
    learningStyle: payload.learningStyle || "Project-first (build & learn)",
    completed: Boolean(payload.completed ?? true),
    updatedAt: new Date().toISOString()
  };

  await db.collection("assessments").updateOne({ userId }, { $set: normalized }, { upsert: true });
  const { userId: _u, ...out } = normalized;
  return out;
}

async function getProgressState(userId) {
  const defaultProgress = {
    targetCareerId: "fullstack-dev",
    compareCareerIds: ["fullstack-dev", "ai-app-engineer", "data-scientist"],
    completedMilestones: [],
    studyLogs: []
  };
  const db = activeDb();
  if (!db) return defaultProgress;
  const doc = await db.collection("progress_states").findOne({ userId }, { projection: { _id: 0, userId: 0 } });
  return doc || defaultProgress;
}

async function saveProgressState(userId, patch) {
  const db = requireLiveDb();
  const current = await getProgressState(userId);
  const next = {
    userId,
    targetCareerId: patch.targetCareerId ?? current.targetCareerId,
    compareCareerIds: Array.isArray(patch.compareCareerIds) ? patch.compareCareerIds : current.compareCareerIds,
    completedMilestones: Array.isArray(patch.completedMilestones) ? patch.completedMilestones : current.completedMilestones,
    studyLogs: Array.isArray(patch.studyLogs) ? patch.studyLogs : current.studyLogs,
    updatedAt: new Date().toISOString()
  };

  await db.collection("progress_states").updateOne({ userId }, { $set: next }, { upsert: true });
  const { userId: _u, ...out } = next;
  return out;
}

/* ---------- Placement Applications (LAKSHYA Portal Tracker) ---------- */
async function listApplications(userId) {
  const db = activeDb();
  if (!db) return null;
  return db
    .collection("placement_applications")
    .find({ userId }, { projection: { _id: 0 } })
    .sort({ updatedAt: -1 })
    .toArray();
}

async function createApplication(userId, payload) {
  const db = requireLiveDb();
  const now = new Date().toISOString();
  const doc = {
    id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    postingId: payload.postingId || null,
    companyName: String(payload.companyName).trim(),
    roleTitle: String(payload.roleTitle).trim(),
    sourceType: payload.sourceType || "On-Campus (LAKSHYA)",
    status: payload.status || "Applied",
    deadline: payload.deadline || "",
    notes: payload.notes ? String(payload.notes).trim() : "",
    createdAt: now,
    updatedAt: now
  };
  await db.collection("placement_applications").insertOne(doc);
  const { _id, ...out } = doc;
  return out;
}

async function updateApplication(userId, appId, patch) {
  const db = requireLiveDb();
  const updateFields = { updatedAt: new Date().toISOString() };
  if (patch.status) updateFields.status = patch.status;
  if (patch.notes !== undefined) updateFields.notes = String(patch.notes).trim();
  if (patch.deadline !== undefined) updateFields.deadline = patch.deadline;

  const res = await db.collection("placement_applications").updateOne(
    { id: appId, userId },
    { $set: updateFields }
  );
  if (!res.matchedCount) return null;
  return db.collection("placement_applications").findOne({ id: appId, userId }, { projection: { _id: 0 } });
}

async function deleteApplication(userId, appId) {
  const db = requireLiveDb();
  const res = await db.collection("placement_applications").deleteOne({ id: appId, userId });
  return res.deletedCount > 0;
}

/* ---------- Interview Preparation ---------- */
async function getInterviewPrep(userId) {
  const defaultPrep = {
    completedTopics: [],
    confidenceRating: 3,
    mockNotes: "",
    lastPracticedAt: null
  };
  const db = activeDb();
  if (!db) return null;
  const doc = await db.collection("interview_prep").findOne({ userId }, { projection: { _id: 0, userId: 0 } });
  return doc || defaultPrep;
}

async function saveInterviewPrep(userId, payload) {
  const db = requireLiveDb();
  const current = (await getInterviewPrep(userId)) || {};
  const next = {
    userId,
    completedTopics: Array.isArray(payload.completedTopics) ? payload.completedTopics : current.completedTopics || [],
    confidenceRating: Number(payload.confidenceRating ?? current.confidenceRating ?? 3),
    mockNotes: payload.mockNotes !== undefined ? String(payload.mockNotes) : current.mockNotes || "",
    lastPracticedAt: new Date().toISOString()
  };
  await db.collection("interview_prep").updateOne({ userId }, { $set: next }, { upsert: true });
  const { userId: _u, ...out } = next;
  return out;
}

/* ---------- Company Postings & Admin Governance ---------- */
async function listCompanyPostings() {
  const db = activeDb();
  if (!db) return getDemoSeed().companyPostings.map((p) => ({ ...p, isDemoData: true }));
  return db.collection("company_postings").find({}, { projection: { _id: 0 } }).sort({ id: -1 }).toArray();
}

async function createCompanyPosting({ ownerUserId, title, domain, workMode, requiredSkills, companyName }) {
  const db = requireLiveDb();
  const post = {
    id: `post-${Date.now()}`,
    ownerUserId,
    companyName: companyName || "Partner Organization",
    title,
    domain,
    workMode,
    requiredSkills,
    status: "Pending Review",
    createdAt: new Date().toISOString()
  };
  await db.collection("company_postings").insertOne(post);
  const { _id, ...out } = post;
  return out;
}

async function deleteCompanyPosting(id, requester) {
  const db = requireLiveDb();
  const item = await db.collection("company_postings").findOne({ id });
  if (!item) return { found: false };
  if (requester.role !== "admin" && item.ownerUserId && item.ownerUserId !== requester.id) {
    return { found: true, forbidden: true };
  }
  await db.collection("company_postings").deleteOne({ id });
  return { found: true };
}

async function updatePostingStatus(id, status) {
  const db = requireLiveDb();
  const res = await db.collection("company_postings").updateOne({ id }, { $set: { status } });
  return res.matchedCount > 0;
}

async function listPlatformSkills() {
  const db = activeDb();
  if (!db) return [];
  return db.collection("platform_skills").find({}, { projection: { _id: 0 } }).toArray();
}

async function addPlatformSkill(skill, createdBy) {
  const db = requireLiveDb();
  const existing = await db.collection("platform_skills").findOne({ id: skill.id });
  if (existing) {
    const err = new Error("Skill already exists");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }
  const doc = { ...skill, createdBy, createdAt: new Date().toISOString() };
  await db.collection("platform_skills").insertOne(doc);
  return skill;
}

async function removePlatformSkill(skillId) {
  const db = requireLiveDb();
  await db.collection("platform_skills").deleteOne({ id: skillId });
  return true;
}

async function getCareerOverrides() {
  const db = activeDb();
  if (!db) return {};
  const rows = await db.collection("career_overrides").find({}, { projection: { _id: 0 } }).toArray();
  const out = {};
  for (const r of rows) out[r.careerId] = r.outlookLabel;
  return out;
}

async function setCareerOverride(careerId, outlookLabel) {
  const db = requireLiveDb();
  await db.collection("career_overrides").updateOne(
    { careerId },
    { $set: { careerId, outlookLabel, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
  return getCareerOverrides();
}

/* ---------- Legacy /api/profiles Compatibility ---------- */
async function createLegacyProfile({ full_name, email, education, interests }) {
  const db = requireLiveDb();
  const existing = await db.collection("profiles").findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    const err = new Error("Email already exists");
    err.code = "ER_DUP_ENTRY";
    throw err;
  }
  const profileId = Date.now();
  await db.collection("profiles").insertOne({
    id: profileId,
    full_name,
    email: email.toLowerCase().trim(),
    education: education || null,
    interests: interests || null,
    created_at: new Date().toISOString()
  });
  return profileId;
}

async function getLegacyProfiles() {
  const db = requireLiveDb();
  return db.collection("profiles").find({}, { projection: { _id: 0 } }).sort({ id: -1 }).toArray();
}

/* ---------- Visualization Summary Helper ---------- */
async function getLatestStudentSnapshot(userId = null) {
  const db = activeDb();
  if (!db) return { profile: null, assessment: null, progress: null, dbConnected: false };

  let uid = userId;
  if (!uid) {
    const latestAssess = await db.collection("assessments").findOne({}, { sort: { updatedAt: -1 } });
    uid = latestAssess?.userId || "demo-student-1";
  }

  const [profile, assessment, progress] = await Promise.all([
    db.collection("student_profiles").findOne({ userId: uid }, { projection: { _id: 0, userId: 0 } }),
    db.collection("assessments").findOne({ userId: uid }, { projection: { _id: 0, userId: 0 } }),
    db.collection("progress_states").findOne({ userId: uid }, { projection: { _id: 0, userId: 0 } })
  ]);

  return { profile, assessment, progress, dbConnected: true };
}

module.exports = {
  DbUnavailableError,
  initStorage,
  getStorageStatus,
  __setTestDbAdapter,
  findUserForLogin,
  findUserById,
  createUser,
  getAccountForUser,
  saveAccountForUser,
  getAssessment,
  saveAssessment,
  getProgressState,
  saveProgressState,
  listApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  getInterviewPrep,
  saveInterviewPrep,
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
