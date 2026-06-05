import os
from fastapi import FastAPI, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path

from yolo_ai import detect_objects_from_bytes
from gemini_ai import generate_artifact_card
from gradcam_ai import generate_explanation_image
from database import init_db, load_db, add_entry, LeaderboardEntry

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(
    title="Skaner AI",
    version="1.0.0"
)

os.makedirs("static/images", exist_ok=True)
app.mount("/static/images", StaticFiles(directory="static/images"), name="images")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

init_db()

@app.get("/")
async def root():
    return {
        "status": "online",
        "api_key_loaded": bool(os.getenv("GEMINI_API_KEY"))
    }

@app.get("/api/status")
async def get_server_status():
    return {"status": "React widzi serwer"}

@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8"
):
    image_bytes = await file.read()

    detections = detect_objects_from_bytes(image_bytes, model_name)

    artifact = None
    explanation_image = None

    if detections:
        first_label = detections[0]["label"]
        try:
            artifact = generate_artifact_card(first_label)
        except Exception:
            artifact = {
                "name": f"Tajemniczy artefakt kategorii {first_label}",
                "rarity": "Nieznany",
                "power": f"Rozpoznanie obiektu typu {first_label}",
                "xp": 10,
                "description": f"System rozpoznał obiekt jako {first_label}. Karta została utworzona na podstawie wyniku YOLO."
            }
        
        explanation_image = generate_explanation_image(image_bytes, detections)

    return {
        "model": model_name,
        "detections": detections,
        "artifact": artifact,
        "explanation_image": explanation_image
    }

@app.post("/api/leaderboard/add")
async def add_to_leaderboard(entry: LeaderboardEntry):
    new_entry = add_entry(entry)
    return {"status": "Zapisano pomyślnie", "entry_id": new_entry["id"]}

@app.get("/api/leaderboard")
async def get_leaderboard():
    db = load_db()
    return {
        "recent_artifacts": db["entries"]
    }
