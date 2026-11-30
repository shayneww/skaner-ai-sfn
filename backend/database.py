# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import os
import json
import uuid
import base64
from datetime import datetime
from pydantic import BaseModel

DATA_DIR = os.getenv("DATA_DIR", ".")
DB_FILE = os.path.join(DATA_DIR, "leaderboard.json")
IMG_DIR = os.path.join(DATA_DIR, "static", "images")

class LeaderboardEntry(BaseModel):
    artifact_name: str
    rarity: str
    power: str | int
    xp: str | int
    description: str
    author: str
    raw_image_base64: str

def init_db():
    os.makedirs(IMG_DIR, exist_ok=True)
    if not os.path.exists(DB_FILE):
        with open(DB_FILE, "w", encoding="utf-8") as file:
            json.dump({"entries": []}, file)

def load_db():
    try:
        if os.path.getsize(DB_FILE) == 0:
            return {"entries": []}
        with open(DB_FILE, "r", encoding="utf-8") as file:
            return json.load(file)
    except (FileNotFoundError, json.JSONDecodeError):
        return {"entries": []}
    
def save_db(data):
    with open(DB_FILE, "w", encoding="utf-8") as file:
        json.dump(data, file, indent=4, ensure_ascii=False)

def add_entry(entry: LeaderboardEntry):
    db = load_db()
    
    unique_id = uuid.uuid4().hex[:6]
    image_filename = f"artifact_{unique_id}.jpg"
    image_path = os.path.join(IMG_DIR, image_filename)
    
    base64_data = entry.raw_image_base64
    if "," in base64_data:
        base64_data = base64_data.split(",")[1]
        
    with open(image_path, "wb") as img_file:
        img_file.write(base64.b64decode(base64_data))
    
    new_entry = {
        "id": unique_id,
        "timestamp": datetime.now().isoformat(),
        "artifact_name": entry.artifact_name,
        "rarity": entry.rarity,
        "power": str(entry.power),
        "xp": int(entry.xp) if str(entry.xp).isdigit() else entry.xp,
        "description": entry.description,
        "author": entry.author,
        "image_url": f"/static/images/{image_filename}"
    }
    
    db["entries"].insert(0, new_entry)
    save_db(db)
    return new_entry
