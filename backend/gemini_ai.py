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
        prompt = f"""Analyze the attached photo from a lab scanner.
The object detector did not recognize this item (0% confidence / Unknown artifact).
Your task is to identify what concrete everyday object is shown in the photo.

REQUIREMENTS:
1. Reply in EXACTLY ONE concise sentence in English stating what this object is (e.g. 'The photo shows a leather wallet.' or 'The scanned item is a metal door key.').
2. STRICTLY FORBIDDEN to use cosmic, fantasy, sci-fi, game, or poetic language (no words like 'artifact', 'mystical', 'galactic', 'energy', 'superpower'). Reply 100% factually and naturally.
3. Provide a simple, short name of this object in English (1-2 words, e.g. 'Wallet', 'Key', 'Glasses', 'Pen').
4. The user's guess is: '{user_guess or ""}'. If the user guessed this item accurately, set 'bonus_xp': 100. If close: 50. Otherwise: 0.

Return ONLY this exact JSON format:
{{
    "item": "Short object name",
    "sentence": "Exactly one factual sentence describing the object without cosmic language.",
    "bonus_xp": 0
}}
"""
    else:
        prompt = f"""Przeanalizuj załączone zdjęcie ze skanera laboratoryjnego.
Algorytm detekcji nie rozpoznał tego przedmiotu lub nie miał pewności (0% / Nieznany artefakt).
Twoim zadaniem jest ocenić, jaki konkretny przedmiot codziennego użytku znajduje się na zdjęciu.

WYMAGANIA:
1. Odpowiedz w DOKŁADNIE JEDNYM zwięzłym zdaniu w języku polskim, stwierdzającym czym jest ten przedmiot (np. 'Na zdjęciu znajduje się skórzany portfel.' lub 'Zeskanowany przedmiot to metalowy klucz do drzwi.').
2. BEZWZGLĘDNY ZAKAZ używania języka kosmicznego, fantastycznego, sci-fi, gier czy poetyckich metafor (żadnych słów typu 'artefakt', 'mistyczny', 'galaktyczny', 'energia', 'supermoc'). Odpowiedz w 100% rzeczowo i naturalnie.
3. Podaj prostą, krótką nazwę tego przedmiotu po polsku (1-2 słowa, np. 'Portfel', 'Klucz', 'Okulary', 'Długopis').
4. Przypuszczenie użytkownika to: '{user_guess or ""}'. Jeśli użytkownik odgadł ten przedmiot, przypisz 'bonus_xp': 100. Jeśli był blisko: 50. W przeciwnym razie: 0.

Zwróć DOKŁADNIE i WYŁĄCZNIE format JSON:
{{
    "item": "Krótka nazwa przedmiotu",
    "sentence": "Dokładnie jedno zdanie opisujące przedmiot bez kosmicznego języka.",
    "bonus_xp": 0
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
        item = str(data.get("item", "")).strip()
        sentence = str(data.get("sentence", "")).strip()
        bonus_xp = int(data.get("bonus_xp", 0))
    except Exception:
        sentence = text.split("\n")[0].strip()
        item = (
            sentence
            .replace("Na zdjęciu znajduje się ", "")
            .replace("Na zdjęciu jest ", "")
            .replace("Zeskanowany przedmiot to ", "")
            .replace("The photo shows ", "")
            .replace("The scanned item is ", "")
            .strip()
            .rstrip(".")
        )
        bonus_xp = 0

    if sentence:
        sentence_parts = [s.strip() for s in sentence.split(". ") if s.strip()]
        if sentence_parts:
            sentence = sentence_parts[0]
            if not sentence.endswith("."):
                sentence += "."

    if not item or item.lower() in ("nieznany", "nieznany artefakt", "brak", "obiekt", "unknown", "unknown artifact", "none", "object"):
        item = "Identified object" if is_en else "Zidentyfikowany przedmiot"

    if user_guess and bonus_xp == 0:
        ug = user_guess.strip().lower()
        if ug and (ug in item.lower() or ug in sentence.lower()):
            bonus_xp = 100

    return {
        "item": item,
        "sentence": sentence,
        "bonus_xp": bonus_xp
    }

