
"""
Skill Gap Analyzer
------------------
Compares a student's existing skills with career requirements.
"""

from .career_data import CAREERS
from .career_matcher import normalize, clean_list


def analyze_skill_gap(student_skills, career_title):
    """
    Analyze existing and missing skills for a selected career.

    Args:
        student_skills: List of skills possessed by the student.
        career_title: Career selected for analysis.

    Returns:
        Dictionary containing matched skills, missing skills,
        coverage percentage and learning priorities.
    """

    if not isinstance(career_title, str) or not career_title.strip():
        return {
            "success": False,
            "message": "Please provide a valid career title."
        }

    # Find the selected career
    career = next(
        (
            item for item in CAREERS
            if item["title"].lower() == career_title.strip().lower()
        ),
        None
    )

    if career is None:
        return {
            "success": False,
            "message": f"Career '{career_title}' was not found."
        }

    # Normalize student skills
    existing_skills = clean_list(student_skills)

    # Normalize required career skills
    required_skills = sorted({
        normalize(skill) for skill in career["skills"]
    })

    # Find matched skills
    matched_skills = sorted(
        set(existing_skills).intersection(required_skills)
    )

    # Find missing skills
    missing_skills = sorted(
        set(required_skills) - set(existing_skills)
    )

    # Calculate skill coverage
    total_required = len(required_skills)

    if total_required:
        coverage = round(
            (len(matched_skills) / total_required) * 100,
            2
        )
    else:
        coverage = 0.0

    # Generate a simple learning priority list
    learning_priorities = []

    for index, skill in enumerate(missing_skills, start=1):
        learning_priorities.append({
            "priority": index,
            "skill": skill,
            "status": "To Learn"
        })

    return {
        "success": True,
        "career_title": career["title"],
        "total_required_skills": total_required,
        "existing_skills": matched_skills,
        "missing_skills": missing_skills,
        "skills_covered": len(matched_skills),
        "skills_remaining": len(missing_skills),
        "skill_coverage_percentage": coverage,
        "learning_priorities": learning_priorities
    }

