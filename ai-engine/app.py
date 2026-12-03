import os
from flask import Flask, request, jsonify
from src.career_data import CAREERS
from src.career_engine import generate_career_guidance
from src.career_matcher import recommend_careers
from src.skill_gap import analyze_skill_gap
from src.learning_roadmap import generate_learning_roadmap

app = Flask(__name__)


@app.route("/", methods=["GET"])
@app.route("/api/health", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "AI Career Engine API is running!",
        "service": "ai-engine",
        "careers_count": len(CAREERS)
    })


@app.route("/api/careers", methods=["GET"])
def list_careers():
    return jsonify({
        "success": True,
        "careers": CAREERS
    })


@app.route("/api/career-guidance", methods=["POST"])
@app.route("/api/recommendations", methods=["POST"])
def career_guidance():
    student = request.get_json(silent=True)

    if not isinstance(student, dict):
        return jsonify({
            "success": False,
            "message": "Please send valid JSON student information."
        }), 400

    top_n = student.get("top_n", 5)
    if not isinstance(top_n, int) or isinstance(top_n, bool) or top_n < 1:
        top_n = 5

    result = generate_career_guidance(student, top_n=top_n)
    status = 200 if result.get("success") else 400
    return jsonify(result), status


@app.route("/api/skill-gap", methods=["POST"])
def skill_gap():
    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        return jsonify({
            "success": False,
            "message": "Please send valid JSON payload with skills and career_title."
        }), 400

    skills = payload.get("skills", [])
    career_title = payload.get("career_title") or payload.get("careerTitle") or ""
    result = analyze_skill_gap(skills, career_title)
    status = 200 if result.get("success") else 400
    return jsonify(result), status


@app.route("/api/roadmap", methods=["POST"])
def roadmap():
    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):
        return jsonify({
            "success": False,
            "message": "Please send valid JSON payload with skills and career_title."
        }), 400

    skills = payload.get("skills", [])
    career_title = payload.get("career_title") or payload.get("careerTitle") or ""
    result = generate_learning_roadmap(skills, career_title)
    status = 200 if result.get("success") else 400
    return jsonify(result), status


if __name__ == "__main__":
    port = int(os.environ.get("PORT") or os.environ.get("AI_ENGINE_PORT") or 5001)
    debug = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
    app.run(host="127.0.0.1", port=port, debug=debug)
