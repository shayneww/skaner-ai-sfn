# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import cv2
import numpy as np
import base64
import torch
import logging
from ultralytics import YOLO
from pytorch_grad_cam import EigenCAM
from pytorch_grad_cam.utils.image import show_cam_on_image

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
raw_model = YOLO("yolov8m.pt").model.to(device).eval()

class YOLOv8Wrapper(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, x):
        result = self.model(x)
        return result[0] if isinstance(result, tuple) else result

wrapped_model = YOLOv8Wrapper(raw_model)
target_layers = [raw_model.model[-2]]
cam = EigenCAM(model=wrapped_model, target_layers=target_layers)

def generate_explanation_image(image_bytes, detections, model_name="yolov8"):
    if not detections:
        return None

    try:
        nparr = np.frombuffer(image_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img_float = np.float32(img_rgb) / 255.0
        
        if model_name == "yolox_tiny":
            from yolox_ai import activation_map
            grayscale_cam = activation_map(img)
        else:
            h, w = img_float.shape[:2]
            img_resized = cv2.resize(img_float, (640, 640))
            input_tensor = torch.from_numpy(img_resized).permute(2, 0, 1).unsqueeze(0).to(device)
            grayscale_cam_640 = cam(input_tensor=input_tensor)[0, :]
            grayscale_cam = cv2.resize(grayscale_cam_640, (w, h))
        cam_image = show_cam_on_image(img_float, grayscale_cam, use_rgb=True)
        res_img = cv2.cvtColor(cam_image, cv2.COLOR_RGB2BGR)
        
        for det in detections:
            x1, y1, x2, y2 = int(det["x1"]), int(det["y1"]), int(det["x2"]), int(det["y2"])
            cv2.rectangle(res_img, (x1, y1), (x2, y2), (255, 255, 0), 2)

        _, buffer = cv2.imencode('.jpg', res_img)
        return f"data:image/jpeg;base64,{base64.b64encode(buffer).decode('utf-8')}"

    except Exception:
        logging.exception("Nie udało się utworzyć EigenCAM dla %s", model_name)
        return None
