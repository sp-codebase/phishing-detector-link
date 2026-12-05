from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.append(BASE_DIR)

from deepfake_detector import analyze_uploaded_file

app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy"}), 200


@app.route("/deepfake", methods=["POST"])
@app.route("/api/deepfake/detect", methods=["POST"])
def detect_deepfake():
    file = request.files.get("file") or request.files.get("image")

    if not file:
        return jsonify({"error": "No file uploaded"}), 400

    try:
        result = analyze_uploaded_file(file)
        return jsonify(result), 200

    except Exception as e:
        print("Deepfake detection error:", str(e))
        return jsonify({"error": "Detection failed", "details": str(e)}), 500


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)