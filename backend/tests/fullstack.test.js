const fs = require("fs");
const os = require("os");
const path = require("path");
const request = require("supertest");

const tempStorePath = path.join(os.tmpdir(), `pathpilot-backend-test-${Date.now()}.json`);
process.env.BACKEND_DEV_STORE = tempStorePath;
process.env.ALLOW_LOCAL_FALLBACK = "true";

const storage = require("../src/services/storage");
const app = require("../src/app");

beforeAll(async () => {
  await storage.initStorage({ forceMode: "json-dev-fallback" });
});

afterAll(() => {
  try {
    if (fs.existsSync(tempStorePath)) fs.unlinkSync(tempStorePath);
  } catch {
    // Ignore cleanup errors
  }
});

describe("Auth, Role Authorization & Persistence APIs", () => {
  let studentToken = "";
  let companyToken = "";
  let adminToken = "";

  test("rejects protected routes without token", async () => {
    const res = await request(app).get("/api/account/me");
    expect(res.statusCode).toBe(401);

    const adminRes = await request(app).get("/api/admin/overview");
    expect(adminRes.statusCode).toBe(401);
  });

  test("registers a new student and logs in across all 3 roles", async () => {
    const regRes = await request(app).post("/api/auth/register").send({
      role: "student",
      fullName: "Test Student",
      email: "test.student@example.com",
      password: "password123"
    });
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.token).toBeTruthy();
    expect(regRes.body.user.passwordHash).toBeUndefined();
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

    const compToAdmin = await request(app)
      .post("/api/admin/skills")
      .set("Authorization", `Bearer ${companyToken}`)
      .send({ name: "Rust", category: "Programming & Web" });
    expect(compToAdmin.statusCode).toBe(403);

    const compToStudentAssess = await request(app)
      .get("/api/assessments/me")
      .set("Authorization", `Bearer ${companyToken}`);
    expect(compToStudentAssess.statusCode).toBe(403);
  });

  test("saves and retrieves student account, assessment, and progress", async () => {
    const accUpdate = await request(app)
      .put("/api/account/me")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        fullName: "Test Student Updated",
        email: "test.student@example.com",
        phone: "+91 98765 43210",
        education: "Undergraduate",
        fieldStudy: "Computer Science / IT"
      });
    expect(accUpdate.statusCode).toBe(200);
    expect(accUpdate.body.account.fullName).toBe("Test Student Updated");

    const assessRes = await request(app)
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
    expect(assessRes.statusCode).toBe(200);
    expect(assessRes.body.assessment.skills.python).toBe(80);

    const milestoneRes = await request(app)
      .put("/api/progress/milestones")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({
        milestoneId: "ai-fullstack-dev-java",
        completed: true,
        linkedSkillId: "java",
        completedMilestones: ["ai-fullstack-dev-java"]
      });
    expect(milestoneRes.statusCode).toBe(200);
    expect(milestoneRes.body.progress.completedMilestones).toContain("ai-fullstack-dev-java");

    const logRes = await request(app)
      .post("/api/progress/study-logs")
      .set("Authorization", `Bearer ${studentToken}`)
      .send({ topic: "SQL Practice", hours: 2, skillId: "databases-sql" });
    expect(logRes.statusCode).toBe(201);
    expect(logRes.body.progress.studyLogs.length).toBe(1);

    const vizRes = await request(app)
      .get("/api/visualization/summary")
      .set("Authorization", `Bearer ${studentToken}`);
    expect(vizRes.statusCode).toBe(200);
    expect(vizRes.body.student.name).toBe("Test Student Updated");
    expect(vizRes.body.skills.length).toBe(3);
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
    const postId = postRes.body.posting.id;

    const approveRes = await request(app)
      .patch(`/api/admin/postings/${postId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "Approved" });
    expect(approveRes.statusCode).toBe(200);

    const skillRes = await request(app)
      .post("/api/admin/skills")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "TypeScript", category: "Programming & Web" });
    expect(skillRes.statusCode).toBe(201);
  });
});
