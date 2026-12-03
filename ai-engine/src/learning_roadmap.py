
"""
Learning Roadmap Generator
--------------------------
Creates beginner-friendly learning steps for a selected career.
"""

from .career_data import CAREERS
from .career_matcher import normalize, clean_list


# Beginner activities and project ideas for each skill.
LEARNING_RESOURCES = {
    "python": {
        "activity": "Learn variables, conditions, loops and functions.",
        "project": "Build a simple calculator using Python."
    },
    "java": {
        "activity": "Practise Java variables, loops, classes and methods.",
        "project": "Build a student marks management program."
    },
    "programming": {
        "activity": "Learn programming fundamentals and write small programs.",
        "project": "Create a number guessing game."
    },
    "problem solving": {
        "activity": "Solve beginner programming problems using logical steps.",
        "project": "Create a collection of 10 beginner coding solutions."
    },
    "data structures": {
        "activity": "Study arrays, lists, stacks, queues and linked lists.",
        "project": "Build a student record manager using lists."
    },
    "git": {
        "activity": "Learn Git repositories, commits, branches and merging.",
        "project": "Upload a small programming project to GitHub."
    },
    "sql": {
        "activity": "Practise SELECT, INSERT, UPDATE, DELETE and JOIN queries.",
        "project": "Create a student database using SQL."
    },
    "excel": {
        "activity": "Learn formulas, sorting, filtering and pivot tables.",
        "project": "Create a student marks analysis spreadsheet."
    },
    "statistics": {
        "activity": "Study averages, percentages, distributions and basic probability.",
        "project": "Analyse a small student marks dataset."
    },
    "data visualization": {
        "activity": "Learn charts, graphs and how to present data clearly.",
        "project": "Create a dashboard showing student performance."
    },
    "power bi": {
        "activity": "Learn Power BI charts, data import and dashboard creation.",
        "project": "Build a student performance dashboard."
    },
    "machine learning": {
        "activity": "Understand supervised learning and basic model evaluation.",
        "project": "Build a simple student marks prediction model."
    },
    "mathematics": {
        "activity": "Practise algebra, functions, matrices and basic probability.",
        "project": "Create a small mathematical problem-solving program."
    },
    "deep learning": {
        "activity": "Learn neural network fundamentals and model training concepts.",
        "project": "Build a simple image classification learning demo."
    },
    "data analysis": {
        "activity": "Learn how to clean, explore and interpret datasets.",
        "project": "Analyse a public sample dataset."
    },
    "networking": {
        "activity": "Study IP addresses, DNS, network protocols and network basics.",
        "project": "Draw and explain a small computer network."
    },
    "linux": {
        "activity": "Practise Linux commands, files and permissions.",
        "project": "Create a document explaining 20 useful Linux commands."
    },
    "cybersecurity": {
        "activity": "Study security fundamentals, safe computing and common threats.",
        "project": "Create a cybersecurity awareness guide."
    },
    "security fundamentals": {
        "activity": "Learn authentication, access control and security principles.",
        "project": "Prepare a security checklist for a sample application."
    },
    "figma": {
        "activity": "Learn Figma frames, components and basic design tools.",
        "project": "Design a student login page in Figma."
    },
    "wireframing": {
        "activity": "Practise planning website and application layouts.",
        "project": "Draw a wireframe for a college application."
    },
    "prototyping": {
        "activity": "Learn how to connect screens and create interactive prototypes.",
        "project": "Create a clickable college app prototype."
    },
    "visual design": {
        "activity": "Study layout, typography, spacing and colour principles.",
        "project": "Design a simple website homepage."
    },
    "user research": {
        "activity": "Learn how to identify user needs through simple surveys.",
        "project": "Prepare a sample user research report."
    },
    "html": {
        "activity": "Learn HTML elements, headings, forms and page structure.",
        "project": "Create a personal portfolio webpage."
    },
    "css": {
        "activity": "Learn selectors, colours, layouts and responsive styling.",
        "project": "Style your personal portfolio webpage."
    }
}


def generate_learning_roadmap(student_skills, career_title):
    """
    Generate a learning roadmap for a selected career.

    Args:
        student_skills: Skills the student already possesses.
        career_title: Selected career title.

    Returns:
        A structured learning roadmap.
    """

    if not isinstance(career_title, str) or not career_title.strip():
        return {
            "success": False,
            "message": "Please provide a valid career title."
        }

    # Find career information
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

    # Validate student skills
    existing_skills = set(clean_list(student_skills))

    # Preserve the career dataset's skill order.
    required_skills = [
        normalize(skill) for skill in career["skills"]
    ]

    # Identify skills that need development.
    missing_skills = [
        skill for skill in required_skills
        if skill not in existing_skills
    ]

    roadmap = []

    for index, skill in enumerate(missing_skills, start=1):

        resource = LEARNING_RESOURCES.get(
            skill,
            {
                "activity": f"Study the fundamentals of {skill}.",
                "project": f"Create a beginner practice project using {skill}."
            }
        )

        roadmap.append({
            "step": index,
            "skill": skill,
            "level": "Beginner",
            "activity": resource["activity"],
            "project_idea": resource["project"],
            "status": "Not Started"
        })

    return {
        "success": True,
        "career_title": career["title"],
        "completed_skills": sorted(
            existing_skills.intersection(required_skills)
        ),
        "total_learning_steps": len(roadmap),
        "roadmap": roadmap,
        "message": (
            "All required sample skills are covered."
            if not roadmap
            else "Your beginner learning roadmap is ready."
        )
    }
