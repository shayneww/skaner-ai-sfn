# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
from ultralytics import YOLO
import cv2
import numpy as np

models = {
    "yolov8": YOLO("yolov8n.pt"),
    "yolo11": YOLO("yolo11n.pt"),
}

def detect_objects_from_bytes(image_bytes: bytes, model_name: str = "yolov8"):
    np_array = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(np_array, cv2.IMREAD_COLOR)

    if image is None:
        return []
    
    if model_name == "yolox_tiny":
        from yolox_ai import detect
        detections = detect(image)
        if detections:
            return detections
        return [{"model": model_name, "label": "Nieznany artefakt", "confidence": 0,
                 "x1": 0, "y1": 0, "x2": 0, "y2": 0}]

    model = models.get(model_name, models["yolov8"])
    results = model(image)

    
    detections = []

    for result in results:
        for box in result.boxes:
            confidence = float(box.conf[0])

            if confidence < 0.45:
                continue

            class_id = int(box.cls[0])
            label = model.names[class_id]

            x1, y1, x2, y2 = box.xyxy[0].tolist()

            detections.append({
                "model": model_name,
                "label": label,
                "confidence": round(confidence, 2),
                "x1": int(x1),
                "y1": int(y1),
                "x2": int(x2),
                "y2": int(y2)
            })

    if len(detections) == 0:
        detections.append({
            "model": model_name,
            "label": "Nieznany artefakt",
            "confidence": 0,
            "x1": 0,
            "y1": 0,
            "x2": 0,
            "y2": 0
        })

    return detections
