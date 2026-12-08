# Skaner AI - AI Scanner Lab

> 🇬🇧 **English** | 🇵🇱 **[Wersja polska (README.md)](README.md)**

An interactive educational AI application created and showcased live at the **Silesian Science Festival in Katowice** (*"Artifact Hunters - Interactive AI Mission"*, University of Silesia).
It combines live camera capture ("AI scanner"), real-time object detection ("discoveries, artifacts"), neural network activation explainability (EigenCAM), local voice narration, and generative LLM Explorer Cards. Visitors complete a guided sci-fi mission with an animated robot companion, solve hands-on AI challenges, and save their discoveries to a live leaderboard (nearly 150 objects and hand-drawn sketches were scanned during the festival).

Above all, this project is an approachable science game designed to show the difference between object detection, neural activation visualization, and generative LLM text. It is an educational exhibit rather than a scientific identification or measurement tool.

![AI Scanner Lab start screen live at the Silesian Science Festival](docs/images/en-start-menu.jpg)

## Table of Contents

- [Production Gallery (Silesian Science Festival)](#production-gallery-silesian-science-festival)
- [Team](#team)
- [Post-Festival Reflections](#post-festival-reflections)
- [Features](#features)
- [Architecture](#architecture)
- [Running with Docker](#running-with-docker)
- [API](#api)
- [Local Frontend Development & Tests](#local-frontend-development--tests)
- [Project Structure](#project-structure)
- [Limitations](#limitations)
- [License](#license)

## Production Gallery (Silesian Science Festival)

| Step 1 - CNN Feature Map & Pixel Pattern Task | Step 2 - Object Recognition & Confidence Quiz |
| :---: | :---: |
| ![Feature Map and Find the Cosmic Edge challenge](docs/images/en-feature-map.jpg) | ![Object Recognized: Stuffed Minion via Vision Fallback](docs/images/en-object-recognition.jpg) |
| *Visualizing CNN feature extraction alongside the interactive pixel-edge lab.* | *Vision Fallback recognizing a plush Minion outside the 80 COCO classes, paired with a model-confidence quiz.* |

| Step 3 - EigenCAM Heatmap & Interactive Slider | Step 5 - Generative Explorer Card (LLM) |
| :---: | :---: |
| ![Decision Explained: EigenCAM Heatmap and Photo/Map comparison slider](docs/images/en-eigencam-heatmap.jpg) | ![Explorer Card: Harmonic Echoes of Xylos (+122 XP)](docs/images/en-explorer-card.jpg) |
| *Comparing the original photo against the EigenCAM attention map with a live opacity slider.* | *Cosmic Explorer Card generated in English with rarity, superpower, story, and XP score.* |

| Live Leaderboard Podium (147 Festival Scans) | Custom Physical Scanner Station |
| :---: | :---: |
| ![Top Explorers Podium with 147 Discovered Treasures](docs/images/en-leaderboard-podium.jpg) | ![Physical overhead scanner stand with LED illumination and test props](docs/images/festival-scanner-rig.jpg) |
| *English leaderboard UI showing 147 live discoveries while preserving Polish and English cards in their original language.* | *Overhead camera rig, LED lighting, scan area frame, and test objects used on the festival floor.* |

## Team

| Member | GitHub | Project Role |
| --- | --- | --- |
| Natalia Balicka | [@balickanatalka](https://github.com/balickanatalka) | Technical Lead, Project Manager, Full Stack Developer & AI Engineer |
| Jakub Adamczyk | [@shayneww](https://github.com/shayneww) | Project Initiator, Full Stack Developer & Hardware and Backend Specialist |
| Zuzanna Jasiak | [@zjasiak](https://github.com/zjasiak) | Marketing & Event Coordinator, Frontend Contributor |

Author attribution is also available in [AUTHORS.md](AUTHORS.md) and in the **Authors & License** modal in the application header.

## Post-Festival Reflections

Showcasing Skaner AI live at the Silesian Science Festival was a huge success and an invaluable real-world test of the application in production:

- **Reach and engagement:** several thousand visitors passed through our booth area (including the adjacent zone with educational posters, drawing sheets, and famous-scientist stickers), and several hundred actively participated in the main AI Scanner experience. Many played together in groups (parents with kids, teachers with students, friends), resulting in nearly 150 saved leaderboard entries. We also had over a dozen rewarding technical conversations with engineers and enthusiasts about the architecture, local models, and how computer vision works under the hood.
- **Appeal across all ages:** visitors ranged from young children to adults and seniors, and nearly everyone engaged just as enthusiastically. Hearing genuine reactions like *"oh, is that really how it works?"* and *"so that's how AI actually sees our images!"* was the most rewarding part of the event.
- **Mistakes and hallucinations as a teaching moment:** with unusual objects, the scanner occasionally misclassified an item or produced an amusing hallucination. Most visitors reacted positively (*"right, AI still has a lot to learn"*), while a few were genuinely surprised that AI could be wrong at all. That opened up great conversations about our intentional design choice: rather than plugging in a massive proprietary frontier model, we focused on lightweight local models (with YOLO leading the pipeline, backed by local Ollama or Gemini API) to demonstrate what local AI can do while reinforcing that every AI system can make mistakes.
- **What resonated the most:** beyond learning about heatmaps and hallucinations, visitors loved the physical booth experience crafted by Zuzanna Jasiak (explorer certificates, our educational posters, faculty-provided stickers of famous scientists, drawing sheets for custom creations, and plushies ready to scan). Equally popular were the playful sci-fi Explorer Cards generated by the LLM (such as *"Kosmiczny Mruczek Galaktyczny"* or *"Harmonic Echoes of Xylos"*) and the gamification loop: checking the leaderboard (*"who's #1?"*, *"whoa, I ranked high!"*), entering nicknames, and browsing other visitors' discoveries.

### Takeaways for a Future Edition

Running the exhibit live with hundreds of visitors also surfaced clear UX improvements we would make in a next iteration:

- **Streamlining the "Neuron Activation" step:** clicking through `1 -> 2 -> 3` lengthened the queue and was the least intuitive learning step for younger children. The EigenCAM heatmap and the fact-vs-hallucination quiz communicated AI concepts much more effectively, so we would likely drop the manual neuron-clicking stage in a future edition.
- **Focusing on the core scan-and-rank flow over the Explorer Corner:** while visitors who tried the Explorer Corner on the start screen enjoyed it, on a busy festival floor full of competing booths most people naturally went straight for the centerpiece experience - scanning with AI and entering the leaderboard. Focusing the start screen strictly on the core mission would make onboarding even snappier.
- **Adding a toggle for auto-capture:** the 5-second stillness auto-trigger felt "magical" for quick demos, but whenever we wanted to walk a visitor through the 3 selectable object-detection models first, placing an object immediately started the countdown. A quick auto/manual capture toggle (or choosing the model before arming the timer) would give us the best of both worlds.

## Features

- **Bilingual UI (Polish / English)** toggled from the start menu - switches all UI strings, dual-language YOLO label dictionaries, Supertonic 3 TTS voice language, and generated Explorer Card language (while keeping previously saved leaderboard cards in their original language).
- **Live camera preview & hands-free capture** triggered automatically by motion detection followed by image stabilization.
- **Selectable object detectors**: YOLOv8n, YOLO11n, or YOLOX-Tiny.
- **Detection results** with translated labels, bounding boxes, and confidence gauge.
- **EigenCAM activation heatmap** with an interactive photo/heatmap opacity slider and quiz.
- **Interactive AI literacy tasks** covering hypothesis testing, pixel edges, neural network layers, model confidence, attention maps, and LLM hallucinations.
- **Generative Explorer Cards** with cosmic title, rarity tier, superpower, XP, and short story - powered by local Ollama or Gemini, including single-shot Vision Fallback for items outside the 80 COCO classes.
- **Local neural TTS (Polish & English)** via Supertonic 3 plus Web Audio UI sound effects.
- **Explorer Ranking (`/leaderboard`)** designed for single-monitor kiosks with seamless navigation and auto-scroll spotlighting of the newly scanned discovery.

### Mission Flow

1. Start the mission and grant browser camera access.
2. Place an object in the scan area, move it into frame, and hold steady for automatic capture.
3. Submit your hypothesis of what AI will recognize.
4. Complete the interactive educational challenges during image analysis.
5. Inspect the detection result, EigenCAM heatmap, and neural network layers visualization.
6. Receive your Explorer Card, pick or randomize a nickname, and view the live leaderboard.

The card is automatically saved once displayed using the active nickname (default `Explorer` / `Odkrywca`). The form also allows updating the nickname or retrying a failed save. The captured photo is stored alongside the card on the leaderboard.

Total XP combines the backend card XP (50-500 XP by rarity tier) with up to **75 XP** in educational bonuses: **+25 XP** for a matching prediction hypothesis (covering all 80 COCO classes in Polish & English plus Vision Fallback detections) and **+10 XP** for each solved interactive science challenge (up to 5 tasks).

## Architecture

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS | Camera, mission flow, interactive challenges, cards, leaderboard, and audio playback. |
| Backend | Python 3.12, FastAPI, Pydantic | Detection API, card generation, EigenCAM heatmaps, TTS synthesis, and ranking storage. |
| Computer Vision | PyTorch, Ultralytics, LibreYOLO, OpenCV, `grad-cam` | Object detection and EigenCAM activation maps. |
| Language / Vision Models | Ollama with Gemma 3, Gemini API | Explorer Card storytelling and unknown-object vision identification. |
| Voice Narration | Supertonic 3, ONNX Runtime | Local offline-capable speech synthesis (PL & EN). |
| Serving | Nginx, Docker Compose | Static SPA serving and reverse proxy to the backend API. |
| Storage | JSON & image files | Leaderboard entries in `leaderboard.json`, photos in `static/images/`. |

Docker Compose runs three services: `frontend`, `backend`, and `ollama`. The browser connects to `frontend` on port `8080`, and Nginx proxies `/api/` and `/static/images/` to `backend`. Neither `backend` nor `ollama` exposes host ports by default.

### System Diagram

```mermaid
flowchart LR
  browser["Browser: React, camera & audio"]
  gemini["Gemini API: external service"]

  subgraph compose["Local Docker Compose"]
    nginx["frontend: Nginx, port 8080"]

    subgraph backend["backend: Python / FastAPI, port 8000"]
      api["main.py: endpoints & orchestration"]
      detector["YOLOv8n / YOLO11n / YOLOX-Tiny"]
      eigencam["EigenCAM: activation heatmap"]
      speech["Supertonic 3: WAV synthesis"]
      ranking["database.py: ranking read/write"]
    end

    ollama["ollama: Gemma 3, port 11434"]
    data[("Volume backend_data")]
    models[("Volume ollama_models")]
  end

  browser -->|"HTTP: SPA, API, photos"| nginx
  nginx -->|"HTTP: /api/ & /static/images/"| api
  api -->|"Photo & model choice"| detector
  api -->|"Photo & detection result"| eigencam
  api -->|"Text to speak (PL/EN)"| speech
  api -->|"Cards, nicknames & photos"| ranking
  api -->|"HTTP: card or vision fallback"| ollama
  api -->|"HTTPS: optional card or vision fallback"| gemini
  ranking -->|"leaderboard.json & static/images/"| data
  speech -->|"Model & voice cache"| data
  ollama -->|"Gemma weights"| models
```

Arrows indicate request and data-access direction; responses return to the caller. React runs in the browser while the `frontend` container serves built static assets through Nginx (Vite is used for building and local development).

### Image Analysis Pipeline

1. `Scanner.tsx` captures a JPEG frame once motion settles and submits it via multipart `POST /api/detect` with the selected detector ID, user guess, and active language (`lang`).
2. `main.py` invokes the selected detector adapter: `yolo_ai.py` handles YOLOv8n and YOLO11n, while `yolox_ai.py` handles YOLOX-Tiny.
3. The backend generates the Explorer Card via `gemini_ai.py` or local `ollama_ai.py` (see **AI Models** below for fallback order).
4. `gradcam_ai.py` computes the EigenCAM heatmap: YOLOX uses its own `C3_n4` activations, while YOLOv8n/YOLO11n use a dedicated YOLOv8m model. On failure, the heatmap is safely omitted (`null`).
5. The API returns JSON containing `model`, `detections`, `artifact`, and `explanation_image` (as a base64 data URL). The frontend drives the educational challenges and visual transitions.
6. After revealing the card, the frontend posts to `POST /api/leaderboard/add`. `database.py` persists the entry in JSON and writes the image file to disk; `/leaderboard` polls for fresh entries every 5 seconds.

Voice narration runs on a separate path: `SpeechQueue` calls `GET /api/tts?text=...&lang=...`, `tts_ai.py` synthesizes a WAV response via Supertonic 3, and the browser manages ordered playback with stage-aware cancellation. Interactive click/quiz sound effects are generated locally with the Web Audio API.

### AI Models

| Purpose | Model / ID | Usage |
| --- | --- | --- |
| Default detector | YOLOv8n / `yolov8` | `yolov8n.pt`; displayed as *Lunar Scout*. |
| Alternative detector | YOLO11n / `yolo11` | `yolo11n.pt`; displayed as *Star Explorer*. |
| Alternative detector | YOLOX-Tiny / `yolox_tiny` | `LibreYOLOXt.pt`; displayed as *Cosmic Hunter*. |
| EigenCAM (YOLOv8n & YOLO11n) | YOLOv8m | Dedicated `yolov8m.pt` shared across both Ultralytics detectors. |
| EigenCAM (YOLOX-Tiny) | Same YOLOX-Tiny model | Spatial activations from PAFPN layer `C3_n4`. |
| Cloud LLM / Vision (optional) | Gemini 2.5 Flash-Lite | External service enabled when `GEMINI_API_KEY` is configured. |
| Local Vision-Language Model | Gemma 3 / `gemma3:4b` | Served locally by Ollama. |
| Neural TTS (PL / EN) | Supertonic 3 / `supertonic-3` | Downloaded on first synthesis and cached in `backend_data`. |

For standard YOLO detections, cards are attempted via Gemini first and fall back to local Ollama (text-only for fast ~2-3 s generation). When YOLO detects no confident COCO object, the backend triggers **Vision Fallback** (Ollama first with images downscaled to max 512 px, then Gemini), identifying the concrete object and generating a complete cosmic Explorer Card in a single request. If both models are unavailable, a local template card is returned.

## Running with Docker

### Requirements

- Git and Docker with Compose (on Windows: Docker Desktop with Linux containers).
- A webcam and browser supporting `getUserMedia`.
- Internet access for initial image builds and model downloads.
- At least 8 GB RAM allocated to Docker (12 GB recommended) plus several GB of free disk space for Gemma 3 and container layers.

### Quick Start

In PowerShell (or equivalent shell):

```powershell
git clone https://github.com/shayneww/skaner-ai-sfn.git
Set-Location .\skaner-ai-sfn
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 2400
docker compose ps
```

Open **[http://localhost:8080](http://localhost:8080)** (leaderboard at [http://localhost:8080/leaderboard](http://localhost:8080/leaderboard)). All three services should report `healthy`. After rebuilding the frontend, hard-refresh with **Ctrl+F5**.

Building the backend requires `backend/yolov8n.pt`, `backend/yolo11n.pt`, and `backend/yolov8m.pt` (tracked in this repository). `backend/download_yolox.py` fetches pinned YOLOX-Tiny weights with SHA-256 verification at build time. Ollama pulls Gemma on first startup, and Supertonic downloads voice assets on first narration.

Additional Docker notes: [DOCKER.md](DOCKER.md).

### Configuration

Without a `.env` file, Compose uses defaults. To customize settings, copy `.env.example` in the repository root:

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
```

| Variable | Default | Description |
| --- | --- | --- |
| `FRONTEND_BIND_ADDRESS` | `0.0.0.0` | Frontend bind interface (`127.0.0.1` restricts access to localhost). |
| `FRONTEND_PORT` | `8080` | Host port serving the web app. |
| `OLLAMA_MODEL` | `gemma3:4b` | Model pulled and served by Ollama (must support vision input for Vision Fallback). |
| `GEMINI_API_KEY` | empty | Optional Google Gemini API key; when empty, backend runs fully locally via Ollama. |
| `SUPERTONIC_VOICE` | `F1` | Narrator voice (`F1`-`F5` or `M1`-`M5`). |

Compose reads the root `.env` (not `backend/.env`). Never commit API keys to source control. Re-run `docker compose up -d` after changing `.env`.

### Logs & Stopping

```powershell
docker compose logs --tail 100
docker compose stop
```

Leaderboard data, photos, and the Supertonic cache persist in the `backend_data` volume, while Ollama models persist in `ollama_models` (`docker compose stop` and `docker compose down` without `-v` keep your data). See [DOCKER.md](DOCKER.md) for additional Docker commands.

## API

All endpoints are served through the frontend reverse proxy:

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/status?lang=pl\|en` | Backend liveness response (does not exercise all AI models). |
| `POST` | `/api/detect?model_name=yolov8` | Analyze a captured image: multipart `file`, optional `user_guess`, and `lang` (`pl` / `en`). |
| `GET` | `/api/leaderboard` | Fetch all saved Explorer Cards in `recent_artifacts` (no 50-entry cap). |
| `POST` | `/api/leaderboard/add` | Persist a card, nickname, XP score, and base64 image (`raw_image_base64`). |
| `GET` | `/api/tts?text=...&lang=pl\|en` | Synthesize Polish or English speech to WAV (1-2000 characters). |
| `GET` | `/static/images/{filename}` | Serve a stored discovery photo. |

## Local Frontend Development & Tests

Use Node.js 24 (matching the frontend Docker image):

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Vite proxies `/api` and `/static/images` to `localhost:8000` (run the FastAPI backend locally on port `8000` when using `npm run dev`).

Frontend checks (from `frontend/`):

```powershell
node --test tests/*.test.mjs
npm.cmd run build
npm.cmd run lint
```

The test suite covers scoring, bilingual dictionaries/i18n, model selection, Supertonic speech queue behavior, scan orchestration, header navigation, and visual presentation components.

Backend unit tests live in `backend/tests/test_detection.py` and verify real detection, EigenCAM generation, Vision Fallback, localization, and leaderboard persistence:

```powershell
docker compose run --rm --no-deps -e DATA_DIR=/tmp/skaner-tests `
    --volume "${PWD}/backend/tests:/tests:ro" `
    backend python -m unittest discover -s /tests -v
```

## Project Structure

| Path | Contents |
| --- | --- |
| `frontend/src/pages/` | Main Scanner experience and Explorer Ranking (`/leaderboard`). |
| `frontend/src/components/` | Interactive science challenges, Explorer Corner, mascot, SVG illustrations, and legal notice modal. |
| `frontend/src/constants/`, `frontend/src/utils/` | Model configs, mission text, PL/EN translations (`i18n.ts`), scoring, TTS queue, and Web Audio SFX. |
| `frontend/tests/` | Frontend test suite using `node:test`. |
| `backend/main.py` | FastAPI endpoints and detection/LLM orchestration. |
| `backend/yolo_ai.py`, `backend/yolox_ai.py` | Object detector adapters. |
| `backend/gradcam_ai.py` | EigenCAM activation heatmap generation. |
| `backend/gemini_ai.py`, `backend/ollama_ai.py` | Cloud Gemini and local Ollama LLM/vision integrations. |
| `backend/tts_ai.py`, `backend/database.py` | Supertonic 3 speech synthesis and JSON leaderboard storage. |
| `backend/download_yolox.py`, `backend/tests/` | Pinned YOLOX weight downloader and backend unit tests. |
| `docker/ollama/`, `compose.yaml` | Container orchestration and Ollama model bootstrap. |
| `docs/images/` | Optimized, EXIF-stripped festival photos for both README versions. |

## Limitations

- Detector confidence scores are not guarantees of accuracy; Vision Fallback assigns a fixed placeholder value (`0.75`) rather than a calibrated probability (including when running offline without internet access).
- Prediction hypothesis scoring uses a bilingual dictionary of all 80 COCO classes (with extended synonyms for 10 common classes) plus Vision Fallback label matching, rather than calling an LLM grader.
- EigenCAM highlights neural activations rather than causal proof; YOLOv8n and YOLO11n share a separate YOLOv8m model for their heatmaps, and the UI layer animation is an educational visualization.
- Explorer Cards are imaginative AI-generated texts and may contain inaccuracies.
- Automatic photo capture relies on frame-difference motion/stillness detection rather than semantic object presence.
- The leaderboard uses a JSON file with a single Uvicorn worker and no authentication - intended for local exhibition booths rather than multi-tenant internet hosting.
- Saved leaderboard entries store photos and nicknames without an automatic retention/deletion policy.

## License

Project-authored source code is licensed under **GNU AGPL-3.0-only**, with an additional author-attribution term under section 7(b).
Full license text: [LICENSE](LICENSE). Additional attribution terms: [NOTICE](NOTICE).

Third-party libraries, AI models, weights, logos, and external assets remain under their own licenses and rights - see [MODEL-LICENSES.pl.md](MODEL-LICENSES.pl.md) for details.
