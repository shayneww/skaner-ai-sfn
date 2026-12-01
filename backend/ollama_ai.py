# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import socket
from pathlib import Path
from urllib.parse import urlparse, urlunparse
import json
import base64
import os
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
#OLLAMA_MODEL = "qwen3:4b"
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")



def is_ollama_reachable(url: str = OLLAMA_URL, timeout: float = 1.5) -> bool:
    try:
        parsed = urlparse(_normalize_ollama_url(url))
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 11434
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except Exception:
        return False

def generate_artifact_card_ollama(label: str, image_bytes: bytes = None, user_guess: str = None, lang: str = "pl"):
    """
    Generuje Kartę Odkrywcy na podstawie etykiety obiektu
    zwróconej wcześniej przez YOLO (po polsku lub angielsku zależnie od lang).
    """

    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not label or not label.strip():
        raise ValueError("Nie przekazano etykiety obiektu z YOLO.")

    is_en = str(lang or "pl").strip().lower().startswith("en")

    if is_en:
        prompt = f"""
You are an Explorer Card generator in an educational sci-fi game for children.

The YOLO detector analyzed the photo and detected the following object:

{label}

Based on this result, generate a creative Explorer Card in English.

RARITY CRITERIA:
- Common: very easy-to-find everyday items kept in a pocket or at hand. XP: 50-149.
- Rare: items usually fetched from a drawer, pencil case, kitchen, or bathroom. XP: 151-249.
- Epic: unusual, complex, or valuable items not normally kept right at hand. XP: 250-349.
- Legendary: very rare finds, hard to bring or place on a small desktop scanner. XP: 350-500.

BONUS XP:
The user tried to guess what this object is. Their answer: {user_guess}
Include "bonus_xp" in the JSON:
- Perfect guess: "bonus_xp": 100
- Close guess (category, material, purpose): "bonus_xp": 50
- Wrong or empty/None guess: "bonus_xp": 0

CARD GENERATION RULES:
1. "name": Creative cosmic name in English, max 4 words, appealing to kids (e.g. "Crystal Word Collector", "Galactic Water Guardian").
2. "rarity": Choose EXACTLY ONE value: "Common", "Rare", "Epic", "Legendary".
3. "power": One fun fantasy superpower in English. Max 1 short sentence (~100 chars).
4. "xp": Integer matching the chosen rarity (Common: 50-149, Rare: 151-249, Epic: 250-349, Legendary: 350-500).
5. "description": Short, engaging description for a child in English (max 2-3 short sentences, ~220 chars), sounding like a galactic encyclopedia entry while hinting at the real-world use of the item.

IMPORTANT:
- Write ALL text in English,
- Do not mention YOLO, Ollama, language models, or AI,
- No comments, no Markdown, no text before or after JSON,
- Include ONLY the exact 6 keys below.

Return EXACTLY this JSON format:
{{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "bonus_xp": 0,
    "description": ""
}}
"""
    else:
        prompt = f"""
Jesteś generatorem Kart Odkrywcy w edukacyjnej grze sci-fi dla dzieci.

System YOLO przeanalizował zdjęcie i wykrył następujący obiekt:

{label}

To jest wynik systemu YOLO. Na jego podstawie wygeneruj kreatywną
Kartę Odkrywcy.

Jeżeli nazwa obiektu z YOLO jest po angielsku, zrozum jej znaczenie
i twórz całą kartę po polsku.

KRYTERIA RZADKOŚCI:

Pospolity:
- przedmioty bardzo łatwe do znalezienia,
- często noszone w kieszeni lub znajdujące się pod ręką,
- XP: 50-149.

Rzadki:
- przedmioty, po które zwykle trzeba pójść np. do szuflady,
  piórnika, kuchni albo łazienki,
- XP: 151-249.

Epicki:
- przedmioty bardziej nietypowe, złożone, wartościowe albo takie,
  których zwykle nie ma się bezpośrednio pod ręką,
- XP: 250-349.

Legendarny:
- bardzo nietypowe znaleziska,
- rzeczy trudne do przyniesienia albo rzadko spotykane
  na małym biurkowym skanerze,
- XP: 350-500.


BONUS XP:
Użytkownik spróbował zgadnąć, co to za przedmiot. Jego odpowiedź to: {user_guess}
Dodaj nowe pole do JSONa: "bonus_xp".
Jeśli użytkownik odgadł perfekcyjnie, przyznaj "bonus_xp": 100.
Jeśli był blisko (np. odgadł kategorię, materiał, przeznaczenie), przyznaj "bonus_xp": 50.
Jeśli zupełnie nie trafił (lub nie podał nic sensownego), przyznaj "bonus_xp": 0.
Brak odpowiedzi usera (None) = "bonus_xp": 0.

ZASADY GENEROWANIA KARTY:

1. "name"
Nadaj przedmiotowi kreatywną, kosmiczną nazwę po polsku.
Nazwa powinna mieć maksymalnie 4 słowa.
Powinna być atrakcyjna dla dzieci.

Przykładowy styl:
"Kryształowy Zbieracz Słów"
"Galaktyczny Strażnik Wody"
"Kosmiczny Łapacz Światła"

Nie kopiuj przykładów, jeżeli nie pasują do wykrytego przedmiotu.


2. "rarity"
Wybierz dokładnie jedną wartość:
"Pospolity"
"Rzadki"
"Epicki"
"Legendarny"

Rzadkość ma wynikać z tego, jak łatwo uczestnik może znaleźć
i przynieść dany przedmiot na mały skaner.


3. "power"
Nadaj przedmiotowi jedną zabawną, fantastyczną supermoc.
Maksymalnie jedno krótkie zdanie.
Maksymalnie około 100 znaków.

Przykładowy styl:
"Potrafi zapamiętać każde wypowiedziane w pobliżu słowo."


4. "xp"
Podaj liczbę całkowitą zgodną z wybraną klasą:

Pospolity: 50-149
Rzadki: 151-249
Epicki: 250-349
Legendarny: 350-500


5. "description"
Napisz krótki, ciekawy opis dla dziecka.
Maksymalnie 2-3 krótkie zdania.
Nie przekraczaj około 220 znaków.

Opis powinien brzmieć jak fragment galaktycznej encyklopedii.
Może być fantastyczny i zabawny, ale powinien nawiązywać
do rzeczywistego zastosowania wykrytego przedmiotu.


WAŻNE:

- cała treść ma być po polsku,
- nie podawaj technicznej nazwy YOLO w karcie,
- nie wspominaj o YOLO, Qwen, Ollamie, modelu językowym ani sztucznej inteligencji,
- nie dodawaj komentarzy,
- nie dodawaj Markdown,
- nie dodawaj tekstu przed ani po JSON,
- każdy klucz może wystąpić dokładnie jeden raz,
- nie dodawaj żadnych innych pól.

Zwróć DOKŁADNIE taki format:

{{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "bonus_xp": 0,
    "description": ""
}}
"""

    # Build message content
    message_content = prompt
    images_list = []

    if image_bytes:
        image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        images_list = [image_b64]
        prefix = "Analyze the attached scanner image." if is_en else "Przeanalizuj załączony obraz ze skanera."
        message_content = f"{prefix} {prompt}"

    messages = [{
        "role": "user",
        "content": message_content,
        **(({"images": images_list}) if images_list else {})
    }]

    response = requests.post(
        _normalize_ollama_url(OLLAMA_URL),
        json={
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.2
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

    card = {
        "name": str(raw_card["name"]).strip(),
        "rarity": str(raw_card["rarity"]).strip(),
        "power": str(raw_card["power"]).strip(),
        "xp": raw_card["xp"],
        "bonus_xp": bonus_xp,
        "description": str(raw_card["description"]).strip(),
    }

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
            "Common": (50, 149),
            "Rare": (151, 249),
            "Epic": (250, 349),
            "Legendary": (350, 500),
        }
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
            "Pospolity": (50, 149),
            "Rzadki": (151, 249),
            "Epicki": (250, 349),
            "Legendarny": (350, 500),
        }

    rarity = rarity_map.get(card["rarity"].lower(), card["rarity"])
    card["rarity"] = rarity

    if rarity not in rarity_ranges:
        raise ValueError(
            f"Niepoprawna rzadkość zwrócona przez model: {rarity}"
        )

    try:
        xp = int(card["xp"])
    except (TypeError, ValueError):
        raise ValueError("Model zwrócił niepoprawną wartość XP.")

    min_xp, max_xp = rarity_ranges[rarity]

    if xp < min_xp:
        xp = min_xp
    elif xp > max_xp:
        xp = max_xp

    card["xp"] = xp

    return card

def identify_unknown_object_ollama(image_bytes: bytes, user_guess: str = None, lang: str = "pl") -> dict:
    """
    Wysyła załączone zdjęcie do modelu wizyjnego w Ollama (np. gemma3:4b),
    gdy model YOLO nie wykrył obiektu (0% pewności lub 'Nieznany artefakt').
    Model odpowiada w dokładnie jednym zdaniu bez kosmicznego języka.
    """
    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not image_bytes:
        raise ValueError("Brak bajtów obrazu do analizy przez Ollama.")

    is_en = str(lang or "pl").strip().lower().startswith("en")
    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

    if is_en:
        prompt = f"""Analyze the attached photo from a lab scanner.
The object detector did not recognize this item (0% confidence / Unknown artifact).
Your task is to identify what concrete everyday object is shown in the photo.

REQUIREMENTS:
1. Reply in EXACTLY ONE concise sentence in English stating what this object is (e.g. 'The photo shows a leather wallet.' or 'The scanned item is a metal door key.').
2. STRICTLY FORBIDDEN to use cosmic, fantasy, sci-fi, game, or poetic language (no words like 'artifact', 'mystical', 'galactic', 'energy', 'superpower'). Reply 100% factually and naturally.
3. Provide a simple, short name of this object in English (1-2 words, e.g. 'Wallet', 'Key', 'Glasses', 'Pen').
4. The user's guess is: '{user_guess or ""}'. If the user guessed this item accurately, set 'bonus_xp': 100. If close: 50. Otherwise: 0.

Return EXACTLY this JSON format:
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

Zwróć DOKŁADNIE taki format JSON:
{{
    "item": "Krótka nazwa przedmiotu",
    "sentence": "Dokładnie jedno zdanie opisujące przedmiot bez kosmicznego języka.",
    "bonus_xp": 0
}}
"""

    messages = [{
        "role": "user",
        "content": prompt,
        "images": [image_b64]
    }]

    response = requests.post(
        _normalize_ollama_url(OLLAMA_URL),
        json={
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.1,
                "num_predict": 120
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

    try:
        parsed = json.loads(text)
        item = str(parsed.get("item", "")).strip()
        sentence = str(parsed.get("sentence", "")).strip()
        bonus_xp = int(parsed.get("bonus_xp", 0))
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

