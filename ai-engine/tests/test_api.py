import unittest
from app import app


class TestAiEngineApi(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        res = self.client.get("/api/health")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        self.assertEqual(data["careers_count"], 5)

    def test_career_guidance_endpoint(self):
        res = self.client.post("/api/career-guidance", json={
            "education": "Computer Science",
            "skills": ["Python", "SQL", "Java"],
            "interests": ["coding", "technology"],
            "goals": ["software development"]
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        self.assertGreater(len(data["recommendations"]), 0)
        self.assertIn("skill_gap_analysis", data["recommendations"][0])
        self.assertIn("learning_roadmap", data["recommendations"][0])

    def test_skill_gap_endpoint(self):
        res = self.client.post("/api/skill-gap", json={
            "skills": ["Python", "SQL"],
            "career_title": "Data Analyst"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        self.assertEqual(data["career_title"], "Data Analyst")

    def test_roadmap_endpoint(self):
        res = self.client.post("/api/roadmap", json={
            "skills": ["Python"],
            "career_title": "Software Developer"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertTrue(data["success"])
        self.assertGreater(len(data["roadmap"]), 0)


if __name__ == "__main__":
    unittest.main()
