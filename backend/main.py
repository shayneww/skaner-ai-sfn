# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import os
import logging
from fastapi import FastAPI, UploadFile, File, Form, Response, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pathlib import Path
from tts_ai import synthesize_speech

from yolo_ai import detect_objects_from_bytes
from gemini_ai import generate_artifact_card, identify_unknown_object_gemini

###########################################
from ollama_ai import generate_artifact_card_ollama, identify_unknown_object_ollama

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
async def get_server_status(lang: str = Query("pl", max_length=10)):
    is_en = str(lang or "pl").strip().lower().startswith("en")
    return {"status": "Server connected" if is_en else "Połączono z serwerem"}

@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8",
    user_guess: str = Form(None),
    lang: str = Form("pl")):
    is_en = str(lang or "pl").strip().lower().startswith("en")
    image_bytes = await file.read()

    detections = detect_objects_from_bytes(image_bytes, model_name)

    artifact = None
    explanation_image = None

    is_unknown = (
        not detections
        or detections[0].get("label") == "Nieznany artefakt"
        or detections[0].get("confidence", 0) == 0
    )

    ollama_offline = False

    if is_unknown:
        print("[YOLO] Brak pewnej detekcji (0% / Nieznany artefakt). Pytam model wizyjny o opinię na podstawie zdjęcia...")
        opinion_result = None
        # 1. Najpierw Ollama (lokalny model wizyjny z załączonym zdjęciem)
        try:
            print("[LLM Vision] Próba identyfikacji przez Ollama...")
            opinion_result = (
                identify_unknown_object_ollama(image_bytes, user_guess, lang="en")
                if is_en
                else identify_unknown_object_ollama(image_bytes, user_guess)
            )
            print("[LLM Vision] Sukces identyfikacji przez Ollama")
        except Exception as ollama_err:
            ollama_offline = True
            print(f"[LLM Vision] Ollama niedostępna lub błąd: {ollama_err}")
            # 2. Fallback na Gemini Vision jeśli dostępne
            try:
                print("[LLM Vision] Próba identyfikacji przez Gemini...")
                opinion_result = (
                    identify_unknown_object_gemini(image_bytes, user_guess, lang="en")
                    if is_en
                    else identify_unknown_object_gemini(image_bytes, user_guess)
                )
                print("[LLM Vision] Sukces identyfikacji przez Gemini")
            except Exception as gemini_err:
                print(f"[LLM Vision] Gemini również niedostępne: {gemini_err}")

        if opinion_result and (opinion_result.get("description") or opinion_result.get("sentence")):
            item_label = opinion_result.get("item") or (
                "Identified object" if is_en else "Zidentyfikowany przedmiot"
            )
            description = opinion_result.get("description") or opinion_result.get("sentence")
            bonus_xp = opinion_result.get("bonus_xp", 0)

            # Podmień detekcję, aby UI (radar, lista detekcji, synteza mowy) wskazywały rozpoznany przedmiot
            detections = [{
                "model": "ollama_vision",
                "label": item_label,
                "confidence": 0.75,
                "x1": 0,
                "y1": 0,
                "x2": 0,
                "y2": 0
            }]

            artifact = {
                "name": opinion_result.get("name") or item_label.capitalize(),
                "rarity": opinion_result.get("rarity") or ("Common" if is_en else "Pospolity"),
                "power": opinion_result.get("power") or (
                    f"Reveals hidden galactic clues whenever you examine a {item_label.lower()}."
                    if is_en
                    else f"Odkrywa tajemne kosmiczne sekrety za każdym razem, gdy zbadasz obiekt: {item_label.lower()}."
                ),
                "xp": opinion_result.get("xp", 100),
                "bonus_xp": bonus_xp,
                "description": description
            }
            print(f"[Vision Fallback] Zidentyfikowano obiekt: {item_label} -> {artifact['name']} ({artifact['rarity']}, {artifact['xp']} XP)")
        elif is_en and detections and detections[0].get("label") == "Nieznany artefakt":
            detections[0]["label"] = "Unknown artifact"

    default_unknown_label = "Unknown artifact" if is_en else "Nieznany artefakt"
    first_label = detections[0]["label"] if detections else default_unknown_label
    print(f"[Model] Główny obiekt: {first_label}")

    if artifact is None:
        # 1. Najpierw próbujemy wygenerować kartę przez Gemini
        try:
            print(f"[LLM] Próba Gemini dla obiektu: {first_label}")

            artifact = (
                generate_artifact_card(first_label, user_guess, lang="en")
                if is_en
                else generate_artifact_card(first_label, user_guess)
            )

            if not artifact or "error" in artifact or "name" not in artifact:
                raise ValueError("Gemini zwróciło niepełną lub błędną odpowiedź")

            print("[LLM] Karta wygenerowana przez Gemini")

        except Exception as gemini_error:
            print(f"[LLM] Gemini niedostępne: {gemini_error}")
            if not ollama_offline:
                print("[LLM] Przełączam na Ollama + model lokalny...")
                # 2. Jeśli Gemini nie działa, używamy lokalnego modelu Ollama
                try:
                    artifact = (
                        generate_artifact_card_ollama(first_label, image_bytes, user_guess, lang="en")
                        if is_en
                        else generate_artifact_card_ollama(first_label, image_bytes, user_guess)
                    )

                    if (not artifact or "name" not in artifact):
                        raise ValueError("Ollama zwróciła niepełną odpowiedź")

                    print("[LLM] Karta wygenerowana przez Ollama + model lokalny")

                except Exception as ollama_error:
                    print(f"[LLM] Ollama również niedostępna: {ollama_error}")

            if artifact is None:
                # 3. Ostateczny fallback, jeśli oba LLM-y zawiodą
                if is_en:
                    artifact = {
                        "name": f"Mysterious {first_label} Artifact",
                        "rarity": "Unknown",
                        "power": f"Detected object of type {first_label}",
                        "xp": 10,
                        "description": (
                            f"The system detected this object as {first_label}. "
                            "Card created directly from the YOLO result."
                        ),
                    }
                else:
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
def tts(
    text: str = Query(min_length=1, max_length=2000),
    lang: str = Query("pl", max_length=10),
):
    text = text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Tekst nie może być pusty.")
    try:
        audio = synthesize_speech(text, lang=lang)
    except Exception as error:
        logging.getLogger(__name__).exception("Supertonic speech synthesis failed")
        raise HTTPException(status_code=503, detail="Synteza mowy jest chwilowo niedostępna.") from error
    return Response(content=audio, media_type="audio/wav")
