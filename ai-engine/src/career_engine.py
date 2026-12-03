
"""
Main AI Career Engine
---------------------
Combines career recommendations, skill-gap analysis
and learning roadmap generation.
"""

from .career_matcher import recommend_careers
from .skill_gap import analyze_skill_gap
from .learning_roadmap import generate_learning_roadmap


def generate_career_guidance(student, top_n=5):
    """
    Generate complete career guidance for a student.

    Returns recommendations with:
    - Career match scores
    - Matched and missing skills
    - Skill-gap analysis
    - Beginner learning roadmaps
    """

    # Generate career recommendations
    result = recommend_careers(student, top_n=top_n)

    # Handle insufficient or invalid profiles
    if not result["success"]:
        return result

    skills = student.get("skills", [])

    complete_recommendations = []

    for recommendation in result["recommendations"]:

        career_title = recommendation["career_title"]

        # Analyze skill gaps
        skill_gap = analyze_skill_gap(
            skills,
            career_title
        )

        # Generate learning roadmap
        roadmap = generate_learning_roadmap(
            skills,
            career_title
        )

        # Combine all information
        complete_recommendations.append({
            **recommendation,
            "skill_gap_analysis": skill_gap,
            "learning_roadmap": roadmap
        })

    return {
        "success": True,
        "message": "Complete career guidance generated successfully.",
        "score_note": result["score_note"],
        "student_profile_summary": {
            "education": student.get("education", ""),
            "skills": skills,
            "interests": student.get("interests", []),
            "goals": student.get("goals", [])
        },
        "total_careers_analyzed": len(
            complete_recommendations
        ),
        "recommendations": complete_recommendations
    }
