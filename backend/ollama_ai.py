# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import socket
from urllib.parse import urlparse
import json
import base64
import os
import requests


OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434/api/chat")
#OLLAMA_MODEL = "qwen3:4b"
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "gemma3:4b")



def is_ollama_reachable(url: str = OLLAMA_URL, timeout: float = 0.25) -> bool:
    try:
        parsed = urlparse(url)
        host = parsed.hostname or "127.0.0.1"
        port = parsed.port or 11434
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except Exception:
        return False

def generate_artifact_card_ollama(label: str, image_bytes: bytes = None, user_guess: str = None):
    """
    Generuje Kartę Odkrywcy na podstawie etykiety obiektu
    zwróconej wcześniej przez YOLO.

    Przykład:
        YOLO wykrywa "bottle"
        -> label = "bottle"
        -> lokalny model generuje kartę butelki
    """

    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not label or not label.strip():
        raise ValueError("Nie przekazano etykiety obiektu z YOLO.")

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
        message_content = f"Przeanalizuj załączony obraz ze skanera. {prompt}"

    messages = [{
        "role": "user",
        "content": message_content,
        **(({"images": images_list}) if images_list else {})
    }]

    response = requests.post(
        OLLAMA_URL,
        json={
            "model": OLLAMA_MODEL,
            "messages": messages,
            "stream": False,
            "format": "json",
            "options": {
                "temperature": 0.2
            }
        },
        timeout=(0.5, 30)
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

    card = json.loads(text)

    required_keys = {
        "name",
        "rarity",
        "power",
        "xp",
        "description",
        "bonus_xp"
    }

    if set(card.keys()) != required_keys:
        raise ValueError(
            f"Niepoprawna struktura karty. "
            f"Otrzymane pola: {list(card.keys())}"
        )

    rarity_ranges = {
        "Pospolity": (50, 149),
        "Rzadki": (151, 249),
        "Epicki": (250, 349),
        "Legendarny": (350, 500)
    }

    rarity = card["rarity"]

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

def identify_unknown_object_ollama(image_bytes: bytes, user_guess: str = None) -> dict:
    """
    Wysyła załączone zdjęcie do modelu wizyjnego w Ollama (np. gemma3:4b),
    gdy model YOLO nie wykrył obiektu (0% pewności lub 'Nieznany artefakt').
    Model odpowiada w dokładnie jednym zdaniu po polsku bez kosmicznego języka.
    """
    if not is_ollama_reachable():
        raise ConnectionError(f"Ollama pod adresem {OLLAMA_URL} jest niedostępna.")
    if not image_bytes:
        raise ValueError("Brak bajtów obrazu do analizy przez Ollama.")

    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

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
        OLLAMA_URL,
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
        timeout=(0.5, 30)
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

    if not item or item.lower() in ("nieznany", "nieznany artefakt", "brak", "obiekt"):
        item = "Zidentyfikowany przedmiot"

    if user_guess and bonus_xp == 0:
        ug = user_guess.strip().lower()
        if ug and (ug in item.lower() or ug in sentence.lower()):
            bonus_xp = 100

    return {
        "item": item,
        "sentence": sentence,
        "bonus_xp": bonus_xp
    }

