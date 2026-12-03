
"""
Career Matcher
---------------
Matches student profiles with suitable career paths.
Uses transparent rule-based scoring, not paid AI APIs.
"""

from .career_data import CAREERS


# Match weights for each category
WEIGHTS = {
    "skills": 50,
    "interests": 30,
    "education": 10,
    "goals": 10
}


# Common alternative names and frontend skill/interest IDs
SYNONYMS = {
    "js": "javascript",
    "javascript": "programming",
    "ml": "machine learning",
    "ml-basics": "machine learning",
    "ai": "artificial intelligence",
    "data-ai": "artificial intelligence",
    "ui ux": "user experience",
    "ui/ux": "user experience",
    "design-ux": "user experience",
    "ui-design": "visual design",
    "ux-research": "user research",
    "html-css": "html",
    "databases-sql": "sql",
    "apis-rest": "programming",
    "problem-solving": "problem solving",
    "data-viz": "data visualization",
    "data visualisation": "data visualization",
    "pandas-numpy": "data analysis",
    "spreadsheets": "excel",
    "security-basics": "security fundamentals",
    "threat-analysis": "cybersecurity",
    "security": "cybersecurity",
    "building-apps": "software development",
    "cloud-infra": "technology",
    "automation": "technology",
    "research": "data analysis",
    "product-leadership": "business",
    "c++": "cpp"
}


def normalize(value):
    """Convert text into a consistent format."""
    text = str(value).strip().lower()
    return SYNONYMS.get(text, text)


def clean_list(values):
    """Validate and normalize a list of student inputs."""
    if values is None:
        return []

    if isinstance(values, str):
        values = [values]

    if not isinstance(values, (list, tuple, set)):
        return []

    return sorted({
        normalize(value)
        for value in values
        if isinstance(value, str) and value.strip()
    })



def calculate_category_match(student_values, career_values):
    """Calculate the percentage of career requirements covered."""
    student_set = set(student_values)
    career_set = {normalize(value) for value in career_values}

    matched = sorted(student_set.intersection(career_set))

    if not career_set:
        return 0, matched

    percentage = len(matched) / len(career_set)

    return percentage, matched


def recommend_careers(student, top_n=5):
    """
    Recommend careers based on a student's profile.

    Expected student information:
    {
        "education": "Computer Science",
        "skills": ["Python", "Java"],
        "interests": ["Coding", "Technology"],
        "goals": ["Software development"]
    }
    """

    if not isinstance(student, dict):
        raise ValueError("Student profile must be a dictionary.")

    if not isinstance(top_n, int) or isinstance(top_n, bool) or top_n < 1:
        raise ValueError("top_n must be a positive integer.")

    skills = clean_list(student.get("skills"))
    interests = clean_list(student.get("interests"))
    goals = clean_list(student.get("goals"))

    education_value = student.get("education", "")
    education = normalize(education_value) if isinstance(
        education_value, str
    ) else ""

    if education:
        education = [education]
    else:
        education = []

    # Avoid misleading recommendations with insufficient information.
    available_categories = sum([
        bool(skills),
        bool(interests),
        bool(education),
        bool(goals)
    ])

    if available_categories < 2:
        return {
            "success": False,
            "message": (
                "Please provide information in at least two categories: "
                "skills, interests, education or goals."
            ),
            "recommendations": []
        }

    results = []

    for career in CAREERS:

        skill_ratio, matched_skills = calculate_category_match(
            skills, career["skills"]
        )

        interest_ratio, matched_interests = calculate_category_match(
            interests, career["interests"]
        )

        education_ratio, matched_education = calculate_category_match(
            education, career["education"]
        )

        goal_ratio, matched_goals = calculate_category_match(
            goals, career["interests"]
        )

        ratios = {
            "skills": skill_ratio,
            "interests": interest_ratio,
            "education": education_ratio,
            "goals": goal_ratio
        }

        # Only include categories supplied by the student.
        active_weight = sum(
            WEIGHTS[name]
            for name, values in [
                ("skills", skills),
                ("interests", interests),
                ("education", education),
                ("goals", goals)
            ]
            if values
        )

        weighted_score = sum(
            WEIGHTS[name] * ratios[name]
            for name in ratios
            if (
                (name == "skills" and skills)
                or (name == "interests" and interests)
                or (name == "education" and education)
                or (name == "goals" and goals)
            )
        )

        score = round((weighted_score / active_weight) * 100, 2)

        explanations = []

        if matched_skills:
            explanations.append(
                "Your skills match: " + ", ".join(matched_skills)
            )

        if matched_interests:
            explanations.append(
                "Your interests match: " + ", ".join(matched_interests)
            )

        if matched_education:
            explanations.append(
                "Your education is relevant: " + ", ".join(matched_education)
            )

        if matched_goals:
            explanations.append(
                "Your goals relate to this career."
            )

        if not explanations:
            explanations.append(
                "This career has a low match based on the supplied information."
            )

        results.append({
            "career_title": career["title"],
            "description": career["description"],
            "match_score": score,
            "matched_skills": matched_skills,
            "missing_skills": sorted(
                set(career["skills"]) - set(skills)
            ),
            "matched_interests": matched_interests,
            "matched_education": matched_education,
            "explanation": explanations
        })

    # Highest match score first.
    results.sort(
        key=lambda item: item["match_score"],
        reverse=True
    )

    return {
        "success": True,
        "message": "Career recommendations generated successfully.",
        "score_note": (
            "Scores are rule-based profile-match indicators, "
            "not probabilities of employment or career success."
        ),
        "recommendations": results[:top_n]
    }
