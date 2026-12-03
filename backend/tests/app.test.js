
const request = require("supertest");
const app = require("../src/app");

describe("Health Check API", () => {
  test("should return healthy status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({
      success: true,
      message: "AI Career & Skill Mapping API is running",
      status: "healthy"
    });
  });

  test("should return 404 for unknown routes", async () => {
    const response = await request(app).get("/api/unknown");

    expect(response.statusCode).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
