
import os
import base64

import cv2
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS
from ultralytics import YOLO

app = Flask(__name__)
CORS(app)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024


# Load the trained YOLO model
model = YOLO("exp-2.pt")


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Face Detection API is running",
        "model": "exp-2.pt"
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "healthy", "model_loaded": True})


@app.route("/predict", methods=["POST"])
def predict():

    if "image" not in request.files:
        return jsonify({"error": "No image uploaded"}), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({"error": "No image selected"}), 400

    try:
        # Read image without saving it to disk
        image_bytes = file.read()
        image_array = np.frombuffer(image_bytes, np.uint8)
        image = cv2.imdecode(image_array, cv2.IMREAD_COLOR)

        if image is None:
            return jsonify({"error": "Invalid image file"}), 400

        # Run YOLO detection
        results = model.predict(
            source=image,
            conf=0.25,
            verbose=False
        )

        result = results[0]

        detections = []

        for box in result.boxes:
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            coordinates = box.xyxy[0].tolist()

            detections.append({
                "class": model.names[class_id],
                "confidence": round(confidence * 100, 2),
                "box": [round(value, 2) for value in coordinates]
            })

        # Draw bounding boxes on the image
        annotated_image = result.plot()

        # Convert annotated image to Base64
        success, buffer = cv2.imencode(".jpg", annotated_image)

        if not success:
            return jsonify({"error": "Could not process image"}), 500

        encoded_image = base64.b64encode(
            buffer
        ).decode("utf-8")

        return jsonify({
            "success": True,
            "total_faces": len(detections),
            "detections": detections,
            "image": f"data:image/jpeg;base64,{encoded_image}"
        })

    except Exception as error:
        return jsonify({"error": str(error)}), 500


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({"error": "Image must not exceed 10MB"}), 413


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
