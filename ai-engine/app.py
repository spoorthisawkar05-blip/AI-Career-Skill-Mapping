
from flask import Flask, request, jsonify
from src.career_engine import generate_career_guidance

app = Flask(__name__)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "AI Career Engine API is running!"
    })


@app.route("/api/career-guidance", methods=["POST"])
def career_guidance():
    student = request.get_json(silent=True)

    if not isinstance(student, dict):
        return jsonify({
            "success": False,
            "message": "Please send valid JSON student information."
        }), 400

    result = generate_career_guidance(student)

    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True, port=5000)
