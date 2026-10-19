# Docker lokalnie

Pełna instrukcja dla nowej osoby — pobranie osobnej gałęzi autora,
instalacja narzędzi, edycja i commity: [START-HERE.pl.md](START-HERE.pl.md).

Wymagany Docker Desktop z kontenerami Linux. Uruchom z katalogu projektu:

```powershell
docker compose up -d --build --wait --wait-timeout 2400
```

Strona: http://localhost:8080. Frontend nasłuchuje na wszystkich interfejsach;
można użyć też `http://ADRES-IP-KOMPUTERA:8080`, jeśli zapora pozwala.
API i Ollama są dostępne wyłącznie wewnątrz sieci Compose.
Nginx przekazuje `/api/` i `/static/images/` do backendu, więc ten sam obraz
frontendu działa pod inną domeną lub przez tunel HTTPS bez przebudowy.
Kamera poza localhost wymaga HTTPS i zgody przeglądarki.

Opcjonalnie skopiuj `.env.example` do `.env` i ustaw port, model lub klucze.
Compose czyta plik `.env` w katalogu głównym, nie `backend/.env`.
Bez Gemini działa Ollama. Odczyt działa lokalnie przez Supertonic 3
(SDK Python 1.3.1), po polsku, domyślnie głosem `F1`.
`SUPERTONIC_VOICE` pozwala wybrać `F1`–`F5` lub `M1`–`M5`.
Pierwszy odczyt pobiera model do `/data/supertonic3` w wolumenie `backend_data`;
kolejne odczyty i restarty korzystają z zapisanych plików.
Endpoint `/api/tts?text=...` zwraca WAV i przyjmuje maksymalnie 2000 znaków.
Frontend odtwarza wyłącznie audio z Supertonic; przy błędzie odczyt jest pomijany.
Klucze nie są kopiowane do obrazów.

Pierwszy start pobiera model Gemma (kilka GB) i buduje backend CPU.
Zarezerwuj co najmniej 8 GB RAM dla Dockera; 12 GB daje większy zapas.
Istniejące pliki `backend/yolov8n.pt`, `backend/yolo11n.pt` i
`backend/yolov8m.pt` są wymagane przy budowaniu backendu.
Wolumen `backend_data` przechowuje nowy ranking i obrazy, `ollama_models` modele.
Dotychczasowy lokalny ranking nie jest automatycznie importowany.
Backend działa z jednym workerem ze względu na zapis JSON.

```powershell
docker compose ps
docker compose logs --tail 100
docker compose stop
```

`docker compose down` zachowuje dane. Nie używaj `down -v`, jeśli chcesz je zachować.
