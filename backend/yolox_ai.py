# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
"""YOLOX-Tiny adapter. Apache-2.0 weights, MIT/Apache LibreYOLO implementation."""
import os
from functools import lru_cache
from pathlib import Path

import cv2
import torch
from PIL import Image

WEIGHTS = Path(os.getenv("YOLOX_WEIGHTS", str(Path(__file__).with_name("LibreYOLOXt.pt"))))


@lru_cache(maxsize=1)
def get_model():
    """Load only the audited local checkpoint; never download during requests."""
    from libreyolo.models.yolox.model import LibreYOLOX

    if not WEIGHTS.is_file():
        raise RuntimeError("Brak wag YOLOX-Tiny. Uruchom download_yolox.py lub przebuduj obraz backendu.")
    return LibreYOLOX(str(WEIGHTS), size="t", device="cuda" if torch.cuda.is_available() else "cpu")


def detect(image):
    """Return the existing API detection shape with original-image COCO boxes."""
    model = get_model()
    result = model(Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB)), conf=0.45)
    detections = []
    for xyxy, confidence, class_id in zip(result.boxes.xyxy, result.boxes.conf, result.boxes.cls):
        detections.append({
            "model": "yolox_tiny",
            "label": result.names[int(class_id)],
            "confidence": round(float(confidence), 2),
            **dict(zip(("x1", "y1", "x2", "y2"), (int(value) for value in xyxy))),
        })
    return detections


def activation_map(image):
    """EigenCAM over YOLOX's final spatial PAFPN feature, cropped out of letterbox."""
    from pytorch_grad_cam import EigenCAM
    from libreyolo.models.yolox.utils import preprocess_image

    model = get_model()
    rgb = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
    tensor, _, _, ratio = preprocess_image(rgb, input_size=416)
    tensor = tensor.to(next(model.model.parameters()).device)
    # EigenCAM needs no class gradients. Use the same CNN and preprocessing as detection.
    with EigenCAM(model=model.model, target_layers=[model.model.backbone.C3_n4]) as cam:
        # EigenCAM is class-independent. Explicit targets skip BaseCAM's classifier
        # argmax, which assumes one tensor rather than YOLOX's multi-scale outputs.
        grayscale = cam(input_tensor=tensor, targets=[])[0]
    height, width = image.shape[:2]
    return cv2.resize(grayscale[:int(height * ratio), :int(width * ratio)], (width, height))
