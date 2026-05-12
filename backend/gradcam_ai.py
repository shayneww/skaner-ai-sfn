import cv2
import numpy as np
import base64


def generate_explanation_image(image, detections):
    explanation = image.copy()

    overlay = explanation.copy()

    for det in detections:
        if det["x1"] == 0 and det["y1"] == 0 and det["x2"] == 0 and det["y2"] == 0:
            continue

        x1, y1, x2, y2 = det["x1"], det["y1"], det["x2"], det["y2"]

        cv2.rectangle(overlay, (x1, y1), (x2, y2), (0, 0, 255), -1)
        cv2.rectangle(explanation, (x1, y1), (x2, y2), (255, 255, 0), 3)

    explanation = cv2.addWeighted(overlay, 0.35, explanation, 0.65, 0)

    _, buffer = cv2.imencode(".jpg", explanation)
    encoded = base64.b64encode(buffer).decode("utf-8")

    return f"data:image/jpeg;base64,{encoded}"