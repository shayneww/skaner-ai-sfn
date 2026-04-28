from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

load_dotenv()

app = FastAPI(
    title="skaner ai",
    description="skaner ai opis",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message" : "Serwer działa",
        "env wczytane" : "tak" if os.getenv("GEMINI_API_KEY") else "nie"
    }

@app.get("/api/status")
async def get_server_status():
    return {
        "status" : "React widzi serwer"
    }