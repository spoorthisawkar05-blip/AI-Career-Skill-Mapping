
import unittest

from src.skill_gap import analyze_skill_gap


class TestSkillGap(unittest.TestCase):

    def test_skill_gap_analysis(self):
        result = analyze_skill_gap(
            ["Python", "Java", "SQL"],
            "Software Developer"
        )

        self.assertTrue(result["success"])
        self.assertEqual(result["skills_covered"], 3)
        self.assertEqual(result["skills_remaining"], 4)
        self.assertAlmostEqual(
            result["skill_coverage_percentage"],
            42.86,
            places=2
        )

    def test_missing_skills_identified(self):
        result = analyze_skill_gap(
            ["Python", "Java", "SQL"],
            "Software Developer"
        )

        self.assertIn("git", result["missing_skills"])
        self.assertIn(
            "data structures",
            result["missing_skills"]
        )

    def test_invalid_career(self):
        result = analyze_skill_gap(
            ["Python"],
            "Unknown Career"
        )

        self.assertFalse(result["success"])

    def test_empty_career(self):
        result = analyze_skill_gap(
            ["Python"],
            ""
        )

        self.assertFalse(result["success"])


if __name__ == "__main__":
    unittest.main()
