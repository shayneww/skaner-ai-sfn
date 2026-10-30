import os
import logging
from fastapi import FastAPI, UploadFile, File, Form, Response, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
from tts_ai import synthesize_speech

from yolo_ai import detect_objects_from_bytes
from gemini_ai import generate_artifact_card

###########################################
from ollama_ai import generate_artifact_card_ollama

from gradcam_ai import generate_explanation_image
from database import init_db, load_db, add_entry, LeaderboardEntry, IMG_DIR

load_dotenv(Path(__file__).resolve().parent / ".env")

app = FastAPI(
    title="Skaner AI",
    version="1.0.0"
)

os.makedirs(IMG_DIR, exist_ok=True)
app.mount("/static/images", StaticFiles(directory=IMG_DIR), name="images")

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
    return {"status": "Połączono z serwerem"}

@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8",
    user_guess: str = Form(None)):
    image_bytes = await file.read()

    detections = detect_objects_from_bytes(image_bytes, model_name)

    artifact = None
    explanation_image = None

    first_label = detections[0]["label"] if detections else "Nieznany artefakt"
    print(f"[YOLO] Wykryty obiekt: {first_label}")

    # 1. Najpierw próbujemy wygenerować kartę przez Gemini
    try:
        print(f"[LLM] Próba Gemini dla obiektu: {first_label}")

        artifact = generate_artifact_card(first_label, user_guess)

        if not artifact or "error" in artifact or "name" not in artifact:
            raise ValueError("Gemini zwróciło niepełną lub błędną odpowiedź")

        print("[LLM] Karta wygenerowana przez Gemini")

    except Exception as gemini_error:
        print(f"[LLM] Gemini niedostępne: {gemini_error}")
        print("[LLM] Przełączam na Ollama + model lokalny...")

        # 2. Jeśli Gemini nie działa, używamy lokalnego Qwena
        try:
            artifact = generate_artifact_card_ollama(first_label, image_bytes, user_guess)

            if (not artifact or "name" not in artifact):
                raise ValueError("Ollama zwróciła niepełną odpowiedź")

            print("[LLM] Karta wygenerowana przez Ollama + model lokalny")

        except Exception as ollama_error:
            print(f"[LLM] Ollama również niedostępna: {ollama_error}")

            # 3. Ostateczny fallback, jeśli oba LLM-y zawiodą
            artifact = {
                "name": (f"Tajemniczy artefakt kategorii {first_label}"),
                "rarity": "Nieznany",
                "power": (f"Rozpoznanie obiektu typu {first_label}"),
                "xp": 10,
                "description": (
                    f"System rozpoznał obiekt jako {first_label}. "
                    "Karta została utworzona na podstawie wyniku YOLO."
                )
            }

    explanation_image = generate_explanation_image(
        image_bytes,
        detections,
        model_name
    )

    return {
        "model": model_name,
        "detections": detections,
        "artifact": artifact,
        "explanation_image": explanation_image
    }

@app.post("/api/leaderboard/add")
async def add_to_leaderboard(entry: LeaderboardEntry):
    new_entry = add_entry(entry)
    
    db = load_db()
    entries = db.get("entries", [])
    
    sorted_entries = sorted(entries, key=lambda x: x.get("xp", 0), reverse=True)
    
    rank = next((i + 1 for i, item in enumerate(sorted_entries) if item["id"] == new_entry["id"]), len(sorted_entries))
    
    return {"status": "Zapisano pomyślnie", "entry_id": new_entry["id"], "position": rank}

@app.get("/api/leaderboard")
async def get_leaderboard():
    db = load_db()
    return {
        "recent_artifacts": db["entries"]
    }

@app.get("/api/tts")
def tts(text: str = Query(min_length=1, max_length=2000)):
    text = text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Tekst nie może być pusty.")
    try:
        audio = synthesize_speech(text)
    except Exception as error:
        logging.getLogger(__name__).exception("Supertonic speech synthesis failed")
        raise HTTPException(status_code=503, detail="Synteza mowy jest chwilowo niedostępna.") from error
    return Response(content=audio, media_type="audio/wav")
