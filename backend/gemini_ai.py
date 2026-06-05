import os
import json
from google import genai
from dotenv import load_dotenv
from pathlib import Path

load_dotenv(Path(__file__).resolve().parent / ".env")

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def generate_artifact_card(label: str):
    prompt = f"""
    Jesteś systemem gry sci-fi dla dzieci.

    Obiekt wykryty przez YOLO: {label}

    Wygeneruj kartę kosmicznego artefaktu jako czysty JSON:
    {{
      "name": "",
      "rarity": "",
      "power": "",
      "xp": 0,
      "description": ""
    }}

    Zasady:
    - name po polsku
    - rarity: Pospolity, Rzadki, Epicki albo Legendarny
    - xp jako liczba (50-200 w zależności od rarity)
    - description maksymalnie 2 zdania
    - odpowiedz TYLKO poprawnym JSON-em
    """

    response = client.models.generate_content(
        model="gemini-2.5-flash-lite",
        contents=prompt,
    )

    text = response.text.strip()
    text = text.replace("```json", "").replace("```", "").strip()

    return json.loads(text)


if __name__ == "__main__":
    print(generate_artifact_card("bottle"))
