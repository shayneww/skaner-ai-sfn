import re

with open('backend/main.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Change main.py to accept user_guess
old_def = '''async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8"
):'''

new_def = '''from fastapi import Form
@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8",
    user_guess: str = Form(None)
):'''
content = content.replace(old_def, new_def).replace('@app.post("/api/detect")\nfrom fastapi import Form\n@app.post("/api/detect")', '@app.post("/api/detect")\nasync def detect(\n    file: UploadFile = File(...),\n    model_name: str = "yolov8",\n    user_guess: str = Form(None)\n):')

content = re.sub(
    r'@app.post\("/api/detect"\)\nasync def detect\(\n    file: UploadFile = File\(\.\.\.\),\n    model_name: str = "yolov8"\n\):',
    '''@app.post("/api/detect")
async def detect(
    file: UploadFile = File(...),
    model_name: str = "yolov8",
    user_guess: str = Form(None)
):''',
    content
)
if "from fastapi import Form" not in content:
    content = content.replace("from fastapi import FastAPI, UploadFile, File, Response", "from fastapi import FastAPI, UploadFile, File, Form, Response")

content = content.replace('generate_artifact_card(first_label)', 'generate_artifact_card(first_label, user_guess)')
content = content.replace('generate_artifact_card_ollama(first_label, image_bytes)', 'generate_artifact_card_ollama(first_label, image_bytes, user_guess)')
content = content.replace('generate_artifact_card_ollama(first_label)', 'generate_artifact_card_ollama(first_label, image_bytes, user_guess)')

with open('backend/main.py', 'w', encoding='utf-8') as f:
    f.write(content)

# Update gemini_ai.py
with open('backend/gemini_ai.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('def generate_artifact_card(label: str):', 'def generate_artifact_card(label: str, user_guess: str = None):')
bonus_prompt = r'''
      POZOSTAŁE ZASADY:
      1. "name": Nadaj obiektowi kreatywną, kosmiczną nazwę po polsku.'''
new_bonus_prompt = r'''
      BONUS XP:
      Użytkownik spróbował zgadnąć, co to za przedmiot. Jego odpowiedź to: {user_guess}
      Dodaj nowe pole do JSONa: "bonus_xp".
      Jeśli użytkownik odgadł perfekcyjnie, przyznaj "bonus_xp": 100.
      Jeśli był blisko (np. odgadł kategorię, materiał, przeznaczenie), przyznaj "bonus_xp": 50.
      Jeśli zupełnie nie trafił (lub nie podał nic sensownego), przyznaj "bonus_xp": 0.
      Brak odpowiedzi usera (None) = "bonus_xp": 0.

      POZOSTAŁE ZASADY:
      1. "name": Nadaj obiektowi kreatywną, kosmiczną nazwę po polsku.'''
content = content.replace(bonus_prompt, new_bonus_prompt)
if '{user_guess}' in content and 'f"""' not in content:
    pass # it's already an f-string

with open('backend/gemini_ai.py', 'w', encoding='utf-8') as f:
    f.write(content)

# Update ollama_ai.py
with open('backend/ollama_ai.py', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('def generate_artifact_card_ollama(label: str, image_bytes: bytes = None):', 'def generate_artifact_card_ollama(label: str, image_bytes: bytes = None, user_guess: str = None):')
bonus_prompt_ollama = r'''ZASADY GENEROWANIA KARTY:

1. "name"'''
new_bonus_prompt_ollama = r'''BONUS XP:
Użytkownik spróbował zgadnąć, co to za przedmiot. Jego odpowiedź to: {user_guess}
Dodaj nowe pole do JSONa: "bonus_xp".
Jeśli użytkownik odgadł perfekcyjnie, przyznaj "bonus_xp": 100.
Jeśli był blisko (np. odgadł kategorię, materiał, przeznaczenie), przyznaj "bonus_xp": 50.
Jeśli zupełnie nie trafił (lub nie podał nic sensownego), przyznaj "bonus_xp": 0.
Brak odpowiedzi usera (None) = "bonus_xp": 0.

ZASADY GENEROWANIA KARTY:

1. "name"'''
content = content.replace(bonus_prompt_ollama, new_bonus_prompt_ollama)

json_format = '''{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "description": ""
}'''
new_json_format = '''{
    "name": "",
    "rarity": "",
    "power": "",
    "xp": 0,
    "bonus_xp": 0,
    "description": ""
}'''
content = content.replace(json_format, new_json_format)
content = content.replace('"description"\n    }', '"description",\n        "bonus_xp"\n    }')

with open('backend/ollama_ai.py', 'w', encoding='utf-8') as f:
    f.write(content)
