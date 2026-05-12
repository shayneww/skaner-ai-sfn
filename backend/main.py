from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

from fastapi import UploadFile, File
from yolo_ai import detect_objects_from_bytes
from gemini_ai import generate_artifact_card


load_dotenv()

app = FastAPI(
    title="skaner ai",
    description="skaner ai opis",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message" : "Serwer działa",
        "env wczytane" : "tak" if os.getenv("GEMINI_API_KEY") else "nie"
    }

@app.get("/api/status")
async def get_server_status():
    return {
        "status" : "React widzi serwer"
    }

@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8"
):
    image_bytes = await file.read()

    detections = detect_objects_from_bytes(
        image_bytes,
        model_name
    )

    artifact = None

    if len(detections) > 0:
        first_label = detections[0]["label"]

        try:
            artifact = generate_artifact_card(first_label)
        except Exception as e:
            artifact = {
                "error": str(e)
            }

    return {
        "model": model_name,
        "detections": detections,
        "artifact": artifact
    }