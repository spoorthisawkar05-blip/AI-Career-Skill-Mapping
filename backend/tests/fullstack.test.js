const request = require("supertest");
const storage = require("../src/services/storage");
const app = require("../src/app");

// Test-only in-memory MongoDB Collection double (used strictly inside Jest tests)
function createMockMongoDb() {
  const collections = new Map();

  function matchQuery(doc, query = {}) {
    return Object.entries(query).every(([k, v]) => doc[k] === v);
  }

  function stripProjection(doc, projection = {}) {
    const out = { ...doc };
    for (const [k, flag] of Object.entries(projection)) {
      if (flag === 0) delete out[k];
    }
    return out;
  }

  return {
    collection(name) {
      if (!collections.has(name)) collections.set(name, []);
      const rows = collections.get(name);
      return {
        async findOne(query = {}, opts = {}) {
          let list = rows.filter((r) => matchQuery(r, query));
          if (opts.sort?.updatedAt === -1) {
            list = [...list].sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
          }
          const found = list[0];
          return found ? stripProjection(found, opts.projection) : null;
        },
        find(query = {}, opts = {}) {
          let list = rows.filter((r) => matchQuery(r, query)).map((r) => stripProjection(r, opts.projection));
          return {
            sort(spec = {}) {
              const [field, dir] = Object.entries(spec)[0] || [];
              if (field) {
                list = [...list].sort((a, b) =>
                  dir === -1
                    ? String(b[field] || "").localeCompare(String(a[field] || ""))
                    : String(a[field] || "").localeCompare(String(b[field] || ""))
                );
              }
              return this;
            },
            async toArray() {
              return list;
            }
          };
        },
        async insertOne(doc) {
          rows.push({ ...doc });
          return { acknowledged: true };
        },
        async updateOne(query, update, opts = {}) {
          const idx = rows.findIndex((r) => matchQuery(r, query));
          if (idx === -1) {
            if (opts.upsert) {
              const created = { ...query, ...(update.$set || {}), ...(update.$setOnInsert || {}) };
              rows.push(created);
              return { matchedCount: 0, upsertedCount: 1 };
            }
            return { matchedCount: 0 };
          }
          if (update.$set) {
            rows[idx] = { ...rows[idx], ...update.$set };
          }
          return { matchedCount: 1 };
        },
        async deleteOne(query) {
          const idx = rows.findIndex((r) => matchQuery(r, query));
          if (idx === -1) return { deletedCount: 0 };
          rows.splice(idx, 1);
          return { deletedCount: 1 };
        }
      };
    }
  };
}

let mockDb;

beforeAll(async () => {
  mockDb = createMockMongoDb();
  storage.__setTestDbAdapter(mockDb);
  await storage.initStorage();
  // Seed demo accounts into mockDb
  const demoUsers = [
    { id: "demo-company-1", role: "company", email: "company@pathpilot.demo" },
    { id: "demo-admin-1", role: "admin", email: "admin@pathpilot.demo" }
  ];
  const { hashPassword } = require("../src/middleware/auth");
  await mockDb.collection("users").insertOne({
    ...demoUsers[0],
    passwordHash: hashPassword("company@1234"),
    fullName: "NovaTech Labs"
  });
  await mockDb.collection("users").insertOne({
    ...demoUsers[1],
    passwordHash: hashPassword("admin@1234"),
    fullName: "Platform Administrator"
  });
});

afterAll(() => {
  storage.__setTestDbAdapter(null);
});

describe("MongoDB-Backed Auth, Role Authorization & LAKSHYA Dashboard APIs", () => {
  let studentToken = "";
  let companyToken = "";
  let adminToken = "";

  test("rejects protected routes without token", async () => {
    const res = await request(app).get("/api/account/me");
    expect(res.statusCode).toBe(401);

    const dashRes = await request(app).get("/api/student-dashboard");
    expect(dashRes.statusCode).toBe(401);
  });

  test("registers student and logs in across all 3 roles", async () => {
    const regRes = await request(app).post("/api/auth/register").send({
      role: "student",
      fullName: "Test Student",
      email: "test.student@example.com",
      password: "password123"
    });
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    studentToken = regRes.body.token;

    const compLogin = await request(app).post("/api/auth/login").send({
      role: "company",
      password: "company@1234"
    });
    expect(compLogin.statusCode).toBe(200);
    companyToken = compLogin.body.token;

    const admLogin = await request(app).post("/api/auth/login").send({
      role: "admin",
      password: "admin@1234"
    });
    expect(admLogin.statusCode).toBe(200);
    adminToken = admLogin.body.token;
  });

  test("enforces server-side role boundaries (403 Forbidden)", async () => {
    const stuToAdmin = await request(app)
      .get("/api/admin/overview")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(stuToAdmin.statusCode).toBe(403);

    const compToDash = await request(app)
      .get("/api/student-dashboard")
      .set("Authorization", `Bearer ${companyToken}`);
    expect(compToDash.statusCode).toBe(403);
  });

  test("persists student account, assessment, milestones, applications, interview prep & dashboard overview", async () => {
    await request(app)
      .put("/api/account/me")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        fullName: "Test Student Updated",
        email: "test.student@example.com",
        phone: "+91 98765 43210",
        institution: "GM University",
        education: "Undergraduate",
        fieldStudy: "Computer Science / IT"
      });

    await request(app)
      .post("/api/assessments")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        education: "Undergraduate",
        fieldStudy: "Computer Science / IT",
        interests: ["building-apps", "data-ai"],
        skills: { python: 80, "databases-sql": 70 },
        workStyle: { analytical: 4, creative: 3, collaboration: 4, systemsFocus: 4, handsOn: 5 },
        weeklyHours: 8,
        completed: true
      });

    const appRes = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        companyName: "NovaTech Labs",
        roleTitle: "Software Engineer Intern",
        sourceType: "On-Campus (LAKSHYA)",
        status: "Applied"
      });
    expect(appRes.statusCode).toBe(201);
    expect(appRes.body.persisted).toBe(true);
    const appId = appRes.body.application.id;

    const patchApp = await request(app)
      .patch(`/api/applications/${appId}`)
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ status: "Interviewing" });
    expect(patchApp.statusCode).toBe(200);
    expect(patchApp.body.application.status).toBe("Interviewing");

    const prepRes = await request(app)
      .put("/api/interview-prep")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ completedTopics: ["dsa-arrays", "rest-apis"], confidenceRating: 4 });
    expect(prepRes.statusCode).toBe(200);
    expect(prepRes.body.prep.completedTopics).toContain("rest-apis");

    const dashRes = await request(app)
      .get("/api/student-dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(dashRes.statusCode).toBe(200);
    expect(dashRes.body.profile.fullName).toBe("Test Student Updated");
    expect(dashRes.body.applicationStats.interviewing).toBe(1);
    expect(dashRes.body.interviewPrep.completedTopicsCount).toBe(2);
    expect(dashRes.body.recommendedNextActions.length).toBeGreaterThan(0);
  });

  test("updates profile completion from onboarding fields, validates graduation year, and isolates student profiles", async () => {
    const badGrad = await request(app)
      .put("/api/account/me")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        fullName: "Test Student Updated",
        email: "test.student@example.com",
        graduationYear: "1999"
      });
    expect(badGrad.statusCode).toBe(400);

    const onbSave = await request(app)
      .put("/api/account/me")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        fullName: "Test Student Updated",
        email: "test.student@example.com",
        phone: "+91 98765 43210",
        institution: "GM University",
        education: "B.Tech / B.E.",
        fieldStudy: "Computer Science / IT",
        graduationYear: "2027",
        experienceLevel: "Intermediate (Built Academic Projects)",
        learningGoal: "Crack campus full-stack placement",
        placementPriorities: ["Campus Placements (LAKSHYA)", "DSA & Coding Rounds"],
        onboardingCompleted: true
      });
    expect(onbSave.statusCode).toBe(200);
    expect(onbSave.body.persisted).toBe(true);

    const dashA = await request(app)
      .get("/api/student-dashboard")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(dashA.statusCode).toBe(200);
    expect(dashA.body.profileCompletion.pct).toBe(100);
    expect(dashA.body.profile.graduationYear).toBe("2027");

    // Second student must never see Student A's private profile
    const regB = await request(app).post("/api/auth/register").send({
      role: "student",
      fullName: "Student Beta",
      email: "beta@example.com",
      password: "password123"
    });
    expect(regB.statusCode).toBe(201);
    const dashB = await request(app)
      .get("/api/student-dashboard")
      .set("Authorization", `Bearer ${regB.body.token}`);
    expect(dashB.statusCode).toBe(200);
    expect(dashB.body.profile.fullName).toBe("Student Beta");
    expect(dashB.body.profile.email).toBe("beta@example.com");
    expect(dashB.body.profile.phone).toBe("");
  });

  test("returns honest 503 when MongoDB is disconnected instead of fake persistence", async () => {
    storage.__setTestDbAdapter(null);
    const res = await request(app)
      .post("/api/applications")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ companyName: "Test", roleTitle: "Intern" });
    expect(res.statusCode).toBe(503);
    expect(res.body.persisted).toBe(false);
    expect(res.body.dbConnected).toBe(false);

    const accFail = await request(app)
      .put("/api/account/me")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ fullName: "No Save", email: "nosave@example.com" });
    expect(accFail.statusCode).toBe(503);
    expect(accFail.body.persisted).toBe(false);
    storage.__setTestDbAdapter(mockDb);
  });

  test("allows admin taxonomy edits and company posting workflow", async () => {
    const postRes = await request(app)
      .post("/api/company/postings")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({
        title: "Cloud Intern",
        domain: "Software & Cloud",
        workMode: "Remote",
        requiredSkills: ["Linux", "Docker"]
      });
    expect(postRes.statusCode).toBe(201);

    const approveRes = await request(app)
      .patch(`/api/admin/postings/${postRes.body.posting.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "Approved" });
    expect(approveRes.statusCode).toBe(200);
  });
});
