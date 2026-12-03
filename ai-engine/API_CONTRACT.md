
# Team FARMS - AI Career Engine API Contract

## 1. Project Details

Project: AI Driven Career and Skill Mapping Ecosystem
Team: FARMS
Member: 3 - AI Engine Developer
Programming Language: Python

## 2. Purpose

The AI Engine analyzes student information and provides:

- Career recommendations
- Career match scores
- Matched skills
- Missing skills
- Skill gap analysis
- Beginner learning roadmaps

## 3. Input JSON

The backend sends student information in this format:

{
  "education": "Computer Science",
  "skills": ["Python", "Java", "SQL"],
  "interests": ["Coding", "Technology"],
  "goals": ["Software Development"]
}

## 4. Input Fields

| Field | Type |
|---|---|
| education | String |
| skills | Array of strings |
| interests | Array of strings |
| goals | Array of strings |

At least two information categories must be provided.

## 5. Output Information

The AI Engine returns:

- success
- message
- score_note
- student_profile_summary
- total_careers_analyzed
- recommendations

Each career recommendation contains:

- career_title
- description
- match_score
- matched_skills
- missing_skills
- matched_interests
- matched_education
- explanation
- skill_gap_analysis
- learning_roadmap

## 6. Match Score

Scores range from 0 to 100.

They are rule-based profile matching indicators.
They are NOT probabilities of employment or career success.

## 7. Error Handling

If insufficient information is provided:

{
  "success": false,
  "message": "Please provide information in at least two categories: skills, interests, education or goals.",
  "recommendations": []
}

## 8. Python Function

The main function is:

from src.career_engine import generate_career_guidance

result = generate_career_guidance(student)

## 9. Backend Integration

The backend uses Node.js and Express.

The AI Engine uses Python.

They can communicate through a Python HTTP service.

The integration method and final API endpoint
must be agreed upon with Member 2.

## 10. Limitations

- Uses sample career data.
- Uses rule-based recommendation logic.
- Does not require paid AI APIs.
- Does not guarantee employment.
- Recommendations depend on student input.
