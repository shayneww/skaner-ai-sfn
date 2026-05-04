from ultralytics import YOLO
import cv2
import numpy as np

model = YOLO("yolov8m.pt")

def detect_objects_from_bytes(image_bytes: bytes):
    np_array = np.frombuffer(image_bytes, np.uint8)
    image = cv2.imdecode(np_array, cv2.IMREAD_COLOR)

    if image is None:
        return []

    results = model(image)
    detections = []

    for result in results:
        for box in result.boxes:
            class_id = int(box.cls[0])
            label = model.names[class_id]

            x1, y1, x2, y2 = box.xyxy[0].tolist()
            confidence = round(float(box.conf[0]), 2)
            if confidence >= 0.60:
                display_label = label
            else:
                display_label = "Nieznany Artefakt"

            detections.append({
                "label": display_label,
                "confidence": confidence,
                "x1": int(x1),
                "y1": int(y1),
                "x2": int(x2),
                "y2": int(y2)
            })

    return detections