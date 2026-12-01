# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import os
import json
from google import genai
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parent / ".env")

def _is_valid_gemini_key(raw_key: str | None) -> bool:
    if not raw_key:
        return False
    k = raw_key.strip()
    return bool(k and " " not in k and not k.startswith("xd") and len(k) >= 20)

_raw_gemini_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=_raw_gemini_key.strip()) if _is_valid_gemini_key(_raw_gemini_key) else None

def generate_artifact_card(label: str, user_guess: str = None, lang: str = "pl"):
    if client is None:
        raise ValueError("Brak GEMINI_API_KEY; użyj lokalnego modelu Ollama.")
    is_en = str(lang or "pl").strip().lower().startswith("en")
    if is_en:
        prompt = f"""
    You are a sci-fi game system for kids that scans everyday objects detected by AI and turns them into cosmic artifacts for a galactic encyclopedia.
    Objects are placed on a small desktop scanner.

    Detected object: {label}

    Assess this object's rarity and generate a card in pure JSON format.

    RARITY CRITERIA (rarity) AND XP POINTS:
    Judge how hard it is to find this item and place it on the scanner:
    - Common: Everyday items people keep in a pocket or right at hand. XP: 50-149.
    - Rare: Items you usually fetch from a drawer, pencil case, kitchen, or bathroom. XP: 151-249.
    - Epic: Complex, valuable, or unusual items that take effort to bring to the scanner. XP: 250-349.
    - Legendary: Very unusual finds on a small desktop scanner (rare tools, exotic items, hard to place on a small scanner). XP: 350-500.

    OTHER RULES:
    1. "name": Give the object a creative cosmic name in English (max 4 words).
    2. "rarity": Choose EXACTLY ONE value from: Common, Rare, Epic, Legendary.
    3. "xp": Integer within the range matching the chosen rarity.
    4. "power": A fun, short superpower of the item in English (1 short sentence).
    5. "description": Short kid-friendly description in English (max 2-3 short sentences).
    6. Reply ONLY with valid JSON.

    {{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "description": ""
    }}
    """
    else:
        prompt = f"""
    Jesteś systemem gry sci-fi dla dzieci, który skanuje przedmioty codziennego użytku wykryte przez system AI i zamienia je w kosmiczne artefakty do galaktycznej encyklopedii. 
    Obiekty są kładzione na małym, biurkowym skanerze.

    Obiekt wykryty: {label}

    Twoim zadaniem jest ocenić ten obiekt pod kątem rzadkości i wygenerować kartę w formacie czystego JSON.

    KRYTERIA RZADKOŚCI (rarity) I PUNKTY XP:
    Oceń, jak trudno jest znaleźć ten przedmiot i położyć go na skanerze. Wykaż się logiką:
    - Pospolity: Przedmioty, które każdy ma w kieszeni lub ciągle pod ręką. XP: 50-149.
    - Rzadki: Przedmioty, po które trzeba pójść do szuflady, łazienki czy piórnika. XP: 151-249.
    - Epicki: Przedmioty złożone, cenniejsze lub takie, które wymagają trochę wysiłku, żeby przynieść je na skaner. XP: 250-349.
    - Legendarny: Bardzo nietypowe znaleziska na małym skanerze (np. dziwne narzędzia, rzadkie owoce, coś co ciężko w ogóle postawić na małym skanerze). XP: 350-500.

    POZOSTAŁE ZASADY:
    1. "name": Nadaj obiektowi kreatywną, kosmiczną nazwę po polsku.
    2. "rarity": Wybierz JEDNĄ wartość z listy: Pospolity, Rzadki, Epicki, Legendarny.
    3. "xp": Liczba całkowita w przedziale odpowiednim dla wybranego rarity. Zwiększ XP, jeśli uznasz obiekt za szczególnie ciekawy.
    4. "power": Zabawna, krótka supermoc przedmiotu (1 zdanie).
    5. "description": Krótki opis (maksymalnie 2-3 zdania, łatwy język dla dzieci).
    6. Odpowiedz TYLKO i WYŁĄCZNIE poprawnym formatem JSON.

    {{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "description": ""
    }}
    """

    try:
        response = client.models.generate_content(
            model="gemini-2.5-flash-lite",
            contents=prompt,
        )

        text = response.text.strip()
        text = text.replace("```json", "").replace("```", "").strip()

        return json.loads(text)

    except Exception as e:
        print(f"Błąd API Gemini: {e}")
        raise e

if __name__ == "__main__":
    result = generate_artifact_card("bottle")

def identify_unknown_object_gemini(image_bytes: bytes, user_guess: str = None, lang: str = "pl") -> dict:
    if client is None:
        raise ValueError("Brak GEMINI_API_KEY; użyj lokalnego modelu Ollama.")

    is_en = str(lang or "pl").strip().lower().startswith("en")
    if is_en:
        prompt = f"""Look at the attached photo from a kids' science scanner.
First identify the concrete everyday object shown in the photo, then create a full cosmic Explorer Card for it in English.
Player guess: '{user_guess or ""}' (bonus_xp: 100 exact, 50 close, 0 otherwise).
Rarity & XP: Common (50-149), Rare (151-249), Epic (250-349), Legendary (350-500).
Rules:
- Write ALL text in English,
- Do not mention YOLO, Gemini, Ollama, AI, or vision models,
- Reply ONLY with valid JSON (no Markdown):
{{
    "item": "Simple real object name (1-2 words, e.g. Wallet, Key, Glasses, Pen)",
    "name": "Creative cosmic title (max 4 words)",
    "rarity": "Common",
    "power": "One fun cosmic superpower sentence (~100 chars)",
    "xp": 140,
    "bonus_xp": 0,
    "description": "2-3 short engaging galactic encyclopedia sentences (~220 chars) hinting at the real item."
}}
"""
    else:
        prompt = f"""Spójrz na załączone zdjęcie ze skanera naukowego dla dzieci.
Najpierw rozpoznaj konkretny przedmiot codziennego użytku na zdjęciu, a następnie stwórz dla niego pełną kosmiczną Kartę Odkrywcy po polsku.
Typ gracza: '{user_guess or ""}' (bonus_xp: 100 idealny typ, 50 blisko, 0 pudło).
Rzadkość i XP: Pospolity (50-149), Rzadki (151-249), Epicki (250-349), Legendarny (350-500).
Zasady:
- Cała treść wyłącznie po polsku,
- Nie wspominaj o YOLO, Gemini, Ollamie, AI ani modelu wizyjnym,
- Zwróć TYLKO poprawny JSON (bez Markdown):
{{
    "item": "Prosta prawdziwa nazwa przedmiotu (1-2 słowa, np. Portfel, Klucz, Okulary, Długopis)",
    "name": "Kreatywna kosmiczna nazwa (maksymalnie 4 słowa)",
    "rarity": "Pospolity",
    "power": "Jedno krótkie zdanie zabawnej supermocy (~100 znaków)",
    "xp": 140,
    "bonus_xp": 0,
    "description": "2-3 krótkie zdania z galaktycznej encyklopedii (~220 znaków) nawiązujące do prawdziwego zastosowania przedmiotu."
}}
"""

    from google.genai import types
    image_part = types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg")

    response = client.models.generate_content(
        model="gemini-2.5-flash-lite",
        contents=[image_part, prompt],
    )

    text = response.text.strip().replace("```json", "").replace("```", "").strip()
    try:
        data = json.loads(text)
    except Exception:
        data = {}
    if not isinstance(data, dict):
        data = {}

    item = str(data.get("item", "")).strip()
    description = str(data.get("description") or data.get("sentence") or text.split("\n")[0]).strip()
    name = str(data.get("name", "")).strip()
    power = str(data.get("power", "")).strip()
    rarity = str(data.get("rarity", "Common" if is_en else "Pospolity")).strip()
    try:
        xp = int(data.get("xp", 120) or 120)
    except (TypeError, ValueError):
        xp = 120
    try:
        bonus_xp = int(data.get("bonus_xp", 0) or 0)
    except (TypeError, ValueError):
        bonus_xp = 0

    if not item or item.lower() in ("nieznany", "nieznany artefakt", "brak", "obiekt", "unknown", "unknown artifact", "none", "object"):
        item = "Identified object" if is_en else "Zidentyfikowany przedmiot"

    if not name:
        name = item.capitalize()

    if not power:
        power = (
            f"Reveals hidden galactic clues whenever you examine a {item.lower()}."
            if is_en
            else f"Odkrywa tajemne kosmiczne sekrety za każdym razem, gdy zbadasz obiekt: {item.lower()}."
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

