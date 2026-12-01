# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import socket
import random
from pathlib import Path
from urllib.parse import urlparse, urlunparse
import json
import base64
import os
import cv2
import numpy as np
import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent / ".env")


def _normalize_ollama_url(url: str) -> str:
    """Avoid Windows IPv6 ::1 2s stall/timeout when Ollama binds only 127.0.0.1."""
    try:
        parsed = urlparse(url)
        if parsed.hostname == "localhost":
            port = f":{parsed.port}" if parsed.port else ""
            return urlunparse(parsed._replace(netloc=f"127.0.0.1{port}"))
    except Exception:
        pass
    return url


OLLAMA_URL = _normalize_ollama_url(os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/chat"))
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")
OLLAMA_KEEP_ALIVE = os.getenv("OLLAMA_KEEP_ALIVE", "30m")
OLLAMA_NUM_CTX = int(os.getenv("OLLAMA_NUM_CTX", "1024"))
OLLAMA_VISION_MAX_SIDE = int(os.getenv("OLLAMA_VISION_MAX_SIDE", "512"))
OLLAMA_VISION_JPEG_QUALITY = int(os.getenv("OLLAMA_VISION_JPEG_QUALITY", "75"))

_SESSION = requests.Session()


def is_ollama_reachable(url: str = OLLAMA_URL, timeout: float = 1.5) -> bool:
    try:
        parsed = urlparse(_normalize_ollama_url(url))
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 11434
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except Exception:
        return False


def _prepare_ollama_image_b64(
    image_bytes: bytes,
    max_side: int = OLLAMA_VISION_MAX_SIDE,
    jpeg_quality: int = OLLAMA_VISION_JPEG_QUALITY,
) -> str:
    """Downscale and compress scanner photo before sending to Ollama Vision."""
    try:
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if img is not None:
            h, w = img.shape[:2]
            if max_side > 0 and max(h, w) > max_side:
                scale = max_side / max(h, w)
                img = cv2.resize(
                    img,
                    (max(1, int(w * scale)), max(1, int(h * scale))),
                    interpolation=cv2.INTER_AREA,
                )
            ok, encoded = cv2.imencode(
                ".jpg",
                img,
                [int(cv2.IMWRITE_JPEG_QUALITY), jpeg_quality],
            )
            if ok:
                return base64.b64encode(encoded.tobytes()).decode("ascii")
    except Exception:
        pass
    return base64.b64encode(image_bytes).decode("ascii")


def _normalize_rarity_and_xp(raw_rarity: str, raw_xp, is_en: bool, strict: bool = True) -> tuple[str, int]:
    if is_en:
        rarity_map = {
            "common": "Common",
            "pospolity": "Common",
            "pospolita": "Common",
            "zwykły": "Common",
            "zwykly": "Common",
            "rare": "Rare",
            "rzadki": "Rare",
            "rzadka": "Rare",
            "epic": "Epic",
            "epicki": "Epic",
            "epicka": "Epic",
            "legendary": "Legendary",
            "legendarny": "Legendary",
            "legendarna": "Legendary",
        }
        rarity_ranges = {
            "Common": (50, 150),
            "Rare": (151, 250),
            "Epic": (251, 350),
            "Legendary": (351, 500),
        }
        default_rarity = "Common"
    else:
        rarity_map = {
            "common": "Pospolity",
            "pospolity": "Pospolity",
            "pospolita": "Pospolity",
            "zwykły": "Pospolity",
            "zwykly": "Pospolity",
            "rare": "Rzadki",
            "rzadki": "Rzadki",
            "rzadka": "Rzadki",
            "epic": "Epicki",
            "epicki": "Epicki",
            "epicka": "Epicki",
            "legendary": "Legendarny",
            "legendarny": "Legendarny",
            "legendarna": "Legendarny",
        }
        rarity_ranges = {
            "Pospolity": (50, 150),
            "Rzadki": (151, 250),
            "Epicki": (251, 350),
            "Legendarny": (351, 500),
        }
        default_rarity = "Pospolity"

    rarity_key = str(raw_rarity or "").strip().lower()
    rarity = rarity_map.get(rarity_key, str(raw_rarity or "").strip())

    if rarity not in rarity_ranges:
        if strict:
            raise ValueError(f"Niepoprawna rzadkość zwrócona przez model: {rarity}")
        rarity = default_rarity

    min_xp, max_xp = rarity_ranges[rarity]
    try:
        xp = int(raw_xp)
    except (TypeError, ValueError):
        if strict:
            raise ValueError("Model zwrócił niepoprawną wartość XP.")
        xp = random.randint(min_xp, max_xp)

    if xp < min_xp or xp > max_xp:
        xp = random.randint(min_xp, max_xp)
    elif xp % 10 == 0 or xp in (min_xp, max_xp):
        # Small models (like 4B) strongly anchor on round numbers (100, 120, 150, 200);
        # apply a gentle within-tier jitter so consecutive cards get distinct XP values.
        jitter = random.randint(-19, 19)
        if jitter == 0:
            jitter = random.choice((-7, 7))
        xp = max(min_xp, min(max_xp, xp + jitter))

    return rarity, xp


def generate_artifact_card_ollama(label: str, image_bytes: bytes = None, user_guess: str = None, lang: str = "pl"):
    """
    Generuje Kartę Odkrywcy na podstawie etykiety obiektu
    zwróconej wcześniej przez YOLO (po polsku lub angielsku zależnie od lang).
    Gdy YOLO rozpoznało już obiekt, pomijamy kosztowne kodowanie obrazu przez
    enkoder wizyjny, dzięki czemu karta powstaje w ok. 1.5–2.5 s.
    """

    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not label or not label.strip():
        raise ValueError("Nie przekazano etykiety obiektu z YOLO.")

    is_en = str(lang or "pl").strip().lower().startswith("en")

    if is_en:
        prompt = (
            "You are an Explorer Card generator in an educational sci-fi game for kids.\n"
            f"Detected object: {label}\n"
            f"Player guess: {user_guess}\n"
            "Rarity & XP (classify accurately — do NOT default everything to Common!):\n"
            "- Common (pocket/everyday: pen, phone, keys, bottle, cup): 50-150 XP\n"
            "- Rare (drawer/desk/bag: scissors, book, watch, clock, mouse, remote, glasses): 151-250 XP\n"
            "- Epic (electronics/complex/valuable: laptop, keyboard, camera, headphones, gamepad): 251-350 XP\n"
            "- Legendary (very unusual on a small desktop scanner: vehicle, instrument, rare tool, exotic find): 351-500 XP\n"
            "bonus_xp: 100 exact guess, 50 close guess, 0 wrong/None.\n"
            "Rules: write ONLY in English; no AI/YOLO/Ollama mentions; no Markdown; ONLY valid JSON with these 6 keys:\n"
            '{"name":"creative cosmic title max 4 words","rarity":"Common|Rare|Epic|Legendary",'
            '"power":"1 fun cosmic superpower sentence (~100 chars)","xp":0,"bonus_xp":0,'
            '"description":"2-3 short galactic encyclopedia sentences (~220 chars) hinting at the real item"}'
        )
    else:
        prompt = (
            "Jesteś generatorem Kart Odkrywcy w edukacyjnej grze sci-fi dla dzieci.\n"
            f"Wykryty obiekt (jeśli po angielsku, zrozum znaczenie i pisz wyłącznie po polsku): {label}\n"
            f"Typ gracza: {user_guess}\n"
            "Rzadkość i XP (klasyfikuj trafnie — NIE dawaj wszystkiemu Pospolity!):\n"
            "- Pospolity (kieszeń/codzienne: długopis, telefon, klucze, butelka, kubek): 50-150 XP\n"
            "- Rzadki (szuflada/biurko/plecak: nożyczki, książka, zegarek, zegar, myszka, pilot, okulary): 151-250 XP\n"
            "- Epicki (elektronika/złożone/cenne: laptop, klawiatura, aparat, słuchawki, pad): 251-350 XP\n"
            "- Legendarny (bardzo nietypowe na małym skanerze: pojazd, instrument, rzadkie narzędzie): 351-500 XP\n"
            "bonus_xp: 100 idealny typ, 50 blisko, 0 pudło/None.\n"
            "Zasady: cały tekst po polsku; nie wspominaj o AI/YOLO/Ollamie; bez Markdown; TYLKO JSON z 6 kluczami:\n"
            '{"name":"kreatywna kosmiczna nazwa max 4 słowa","rarity":"Pospolity|Rzadki|Epicki|Legendarny",'
            '"power":"1 krótkie zdanie supermocy (~100 znaków)","xp":0,"bonus_xp":0,'
            '"description":"2-3 krótkie zdania z galaktycznej encyklopedii (~220 znaków) nawiązujące do obiektu"}'
        )

    messages = [{
        "role": "user",
        "content": prompt,
    }]

    response = _SESSION.post(
        _normalize_ollama_url(OLLAMA_URL),
        json={
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": False,
            "format": "json",
            "keep_alive": OLLAMA_KEEP_ALIVE,
            "options": {
                "temperature": 0.55,
                "num_ctx": OLLAMA_NUM_CTX,
                "num_predict": 240,
            }
        },
        timeout=(3, 90)
    )

    response.raise_for_status()

    data = response.json()
    text = data.get("message", {}).get("content", "").strip()

    if not text:
        raise ValueError("Ollama zwróciła pustą odpowiedź.")

    text = (
        text
        .replace("```json", "")
        .replace("```", "")
        .strip()
    )

    raw_card = json.loads(text)

    core_keys = {"name", "rarity", "power", "xp", "description"}
    if not isinstance(raw_card, dict) or not core_keys.issubset(raw_card.keys()):
        raise ValueError(
            f"Niepoprawna struktura karty. "
            f"Otrzymane pola: {list(raw_card.keys()) if isinstance(raw_card, dict) else type(raw_card).__name__}"
        )

    try:
        bonus_xp = int(raw_card.get("bonus_xp", 0) or 0)
    except (TypeError, ValueError):
        bonus_xp = 0

    rarity, xp = _normalize_rarity_and_xp(raw_card["rarity"], raw_card["xp"], is_en, strict=True)

    return {
        "name": str(raw_card["name"]).strip(),
        "rarity": rarity,
        "power": str(raw_card["power"]).strip(),
        "xp": xp,
        "bonus_xp": bonus_xp,
        "description": str(raw_card["description"]).strip(),
    }


def identify_unknown_object_ollama(image_bytes: bytes, user_guess: str = None, lang: str = "pl") -> dict:
    """
    Wysyła przeskalowane zdjęcie do modelu wizyjnego w Ollama (np. gemma3:4b),
    gdy model YOLO nie wykrył obiektu (0% pewności lub 'Nieznany artefakt').
    W JEDNYM zapytaniu rozpoznaje konkretny obiekt ('item') oraz generuje pełną
    kosmiczną Kartę Odkrywcy (name, rarity, power, xp, bonus_xp, description).
    """
    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not image_bytes:
        raise ValueError("Brak bajtów obrazu do analizy przez Ollama.")

    is_en = str(lang or "pl").strip().lower().startswith("en")
    image_b64 = _prepare_ollama_image_b64(image_bytes)

    if is_en:
        prompt = (
            "Look at this photo from a kids' science scanner. First identify the concrete everyday object, "
            "then create a full cosmic Explorer Card for it in English.\n"
            f"Player guess: '{user_guess or ''}' (bonus_xp: 100 exact, 50 close, 0 otherwise).\n"
            "Rarity & XP (vary XP across the full range): Common(50-150), Rare(151-250), Epic(251-350), Legendary(351-500).\n"
            "Rules: write ALL text in English; do not mention AI/YOLO/Ollama/vision model; no Markdown; ONLY JSON:\n"
            '{"item":"simple real object name 1-2 words (e.g. Key, Wallet, Glasses, Pen)",'
            '"name":"creative cosmic title max 4 words",'
            '"rarity":"Common|Rare|Epic|Legendary",'
            '"power":"1 fun cosmic superpower sentence (~100 chars)",'
            '"xp":0,"bonus_xp":0,'
            '"description":"2-3 short engaging galactic encyclopedia sentences (~220 chars) hinting at the real item"}'
        )
    else:
        prompt = (
            "Spójrz na zdjęcie ze skanera naukowego dla dzieci. Najpierw rozpoznaj konkretny przedmiot codziennego użytku, "
            "a następnie stwórz dla niego pełną kosmiczną Kartę Odkrywcy po polsku.\n"
            f"Typ gracza: '{user_guess or ''}' (bonus_xp: 100 trafiony, 50 blisko, 0 pudło).\n"
            "Rzadkość i XP (dobierz zróżnicowaną liczbę w całym przedziale): Pospolity(50-150), Rzadki(151-250), Epicki(251-350), Legendarny(351-500).\n"
            "Zasady: cały tekst po polsku; nie wspominaj o AI/YOLO/Ollamie/modelu wizyjnym; bez Markdown; TYLKO JSON:\n"
            '{"item":"prosta prawdziwa nazwa przedmiotu 1-2 słowa (np. Klucz, Portfel, Okulary, Długopis)",'
            '"name":"kreatywna kosmiczna nazwa max 4 słowa",'
            '"rarity":"Pospolity|Rzadki|Epicki|Legendarny",'
            '"power":"1 krótkie zdanie zabawnej supermocy (~100 znaków)",'
            '"xp":0,"bonus_xp":0,'
            '"description":"2-3 krótkie zdania z galaktycznej encyklopedii (~220 znaków) nawiązujące do prawdziwego zastosowania przedmiotu"}'
        )

    messages = [{
        "role": "user",
        "content": prompt,
        "images": [image_b64]
    }]

    response = _SESSION.post(
        _normalize_ollama_url(OLLAMA_URL),
        json={
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": False,
            "format": "json",
            "keep_alive": OLLAMA_KEEP_ALIVE,
            "options": {
                "temperature": 0.55,
                "num_ctx": OLLAMA_NUM_CTX,
                "num_predict": 240,
            }
        },
        timeout=(3, 90)
    )

    response.raise_for_status()
    data = response.json()
    text = data.get("message", {}).get("content", "").strip()

    if not text:
        raise ValueError("Ollama zwróciła pustą odpowiedź podczas identyfikacji obrazu.")

    text = text.replace("```json", "").replace("```", "").strip()

    parsed = {}
    try:
        parsed = json.loads(text)
    except Exception:
        parsed = {}

    if not isinstance(parsed, dict):
        parsed = {}

    item = str(parsed.get("item", "")).strip()
    description = str(parsed.get("description") or parsed.get("sentence") or "").strip()
    name = str(parsed.get("name", "")).strip()
    power = str(parsed.get("power", "")).strip()
    try:
        bonus_xp = int(parsed.get("bonus_xp", 0) or 0)
    except (TypeError, ValueError):
        bonus_xp = 0

    if not description and text:
        description = text.split("\n")[0].strip()

    if not item or item.lower() in (
        "nieznany", "nieznany artefakt", "brak", "obiekt",
        "unknown", "unknown artifact", "none", "object",
    ):
        item = "Identified object" if is_en else "Zidentyfikowany przedmiot"

    if not name:
        name = item.capitalize()

    if not power:
        power = (
            f"Reveals hidden galactic clues whenever you examine a {item.lower()}."
            if is_en
            else f"Odkrywa tajemne kosmiczne sekrety za każdym razem, gdy zbadasz obiekt: {item.lower()}."
        )

    rarity, xp = _normalize_rarity_and_xp(
        parsed.get("rarity", "Common" if is_en else "Pospolity"),
        parsed.get("xp", 120),
        is_en,
        strict=False,
    )

    if user_guess and bonus_xp == 0:
        ug = user_guess.strip().lower()
        if ug and (ug in item.lower() or ug in description.lower() or ug in name.lower()):
            bonus_xp = 100

    return {
        "item": item,
        "name": name,
        "rarity": rarity,
        "power": power,
        "xp": xp,
        "bonus_xp": bonus_xp,
        "description": description,
        "sentence": description,
    }
