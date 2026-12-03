
import unittest

from src.career_matcher import recommend_careers


class TestCareerMatcher(unittest.TestCase):

    def setUp(self):
        self.student = {
            "education": "Computer Science",
            "skills": ["Python", "Java", "SQL"],
            "interests": ["coding", "technology"],
            "goals": ["software development"]
        }

    def test_recommendations_generated(self):
        result = recommend_careers(self.student)

        self.assertTrue(result["success"])
        self.assertGreater(
            len(result["recommendations"]), 0
        )

    def test_software_developer_recommended(self):
        result = recommend_careers(self.student)

        careers = [
            item["career_title"]
            for item in result["recommendations"]
        ]

        self.assertIn("Software Developer", careers)

    def test_scores_are_valid(self):
        result = recommend_careers(self.student)

        for career in result["recommendations"]:
            self.assertGreaterEqual(
                career["match_score"], 0
            )
            self.assertLessEqual(
                career["match_score"], 100
            )

    def test_insufficient_information(self):
        result = recommend_careers({
            "skills": ["Python"]
        })

        self.assertFalse(result["success"])
        self.assertEqual(result["recommendations"], [])


if __name__ == "__main__":
    unittest.main()
