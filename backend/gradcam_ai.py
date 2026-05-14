import cv2
import numpy as np
import base64
import torch
from ultralytics import YOLO
from pytorch_grad_cam import EigenCAM
from pytorch_grad_cam.utils.image import show_cam_on_image

device = "cuda" if torch.cuda.is_available() else "cpu"
model = YOLO("yolov8m.pt")
model.to(device)

def generate_explanation_image(image_bytes, detections):
    if not detections:
        return None
    
    np_array = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(np_array, cv2.IMREAD_COLOR)
    rgb_img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    float_img = np.float32(rgb_img) / 255.0

    target_layers = [model.model.model[-2]]

    cam = EigenCAM(model=model, target_layers=target_layers)

    tensor_img = torch.from_numpy(float_img).permute(2, 0, 1).unsqueeze(0).to(device)
    grayscale_cam = cam(input_tensor=tensor_img, targets=None)[0, :]
    cam_image = show_cam_on_image(float_img, grayscale_cam, use_rgb=True)

    final_image_bgr = cv2.cvtColor(cam_image, cv2.COLOR_RGB2BGR)
    
    for det in detections:
        x1, y1, x2, y2 = det["x1"], det["y1"], det["x2"], det["y2"]
        if x1 == y1 == x2 == y2 == 0:
            continue

        cv2.rectangle(final_image_bgr, (x1, y1), (x2, y2), (255, 255, 0), 2)
        cv2.putText(final_image_bgr, "XAI: EIGEN-CAM", (x1, y1 - 10),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 0), 2)

    _, buffer = cv2.imencode(".jpg", final_image_bgr)
    encoded = base64.b64encode(buffer).decode("utf-8")

    return f"data:image/jpeg;base64,{encoded}"