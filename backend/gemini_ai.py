import os
import json
from google import genai
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parent / ".env")

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY")) if os.getenv("GEMINI_API_KEY") else None

def generate_artifact_card(label: str, user_guess: str = None):
    if client is None:
        raise ValueError("Brak GEMINI_API_KEY; użyj lokalnego modelu Ollama.")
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
