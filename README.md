# Skaner AI

> 🇵🇱 **Polski** | 🇬🇧 **[English version (README.en.md)](README.en.md)**

Interaktywna aplikacja edukacyjna przygotowana i zaprezentowana na **Śląskim Festiwalu Nauki w Katowicach** (*„Łowcy artefaktów - interaktywna misja z AI”*, Uniwersytet Śląski).
Łączy obraz z kamery ("skaner AI"), rozpoznawanie przedmiotów ("odkryć, artefaktów"), wizualizację aktywacji sieci
neuronowej i generowanie fantastycznych Kart Odkrywców. Uczestnik przechodzi
kosmiczną misję z robotem-przewodnikiem, rozwiązuje zadania o AI i zapisuje
swoje znalezisko w rankingu (podczas festiwalu uczestnicy zeskanowali blisko 150 przedmiotów i rysunków).

Projekt ten to przede wszystkim zabawa naukowa mająca na celu w przyjemny w odbiorze sposób pokazać różnice między detekcją obiektu, wizualizacją aktywacji
modelu i tekstem wygenerowanym przez model językowy. Nie jest narzędziem
do naukowej identyfikacji przedmiotów ani pomiaru ich właściwości.

![Skaner AI na Śląskim Festiwalu Nauki, etap rozpoznawania obiektu i weryfikacji pewności modelu](docs/images/pl-object-recognition.jpg)

## Spis treści

- [Galeria z produkcji (Śląski Festiwal Nauki)](#galeria-z-produkcji-śląski-festiwal-nauki)
- [Zespół](#zespół)
- [Wykorzystanie AI przy tworzeniu projektu](#wykorzystanie-ai-przy-tworzeniu-projektu)
- [Przemyślenia po festiwalu](#przemyślenia-po-festiwalu)
- [Funkcje](#funkcje)
- [Architektura](#architektura)
- [Uruchomienie przez Docker](#uruchomienie-przez-docker)
- [API](#api)
- [Praca nad frontendem i testy](#praca-nad-frontendem-i-testy)
- [Struktura projektu](#struktura-projektu)
- [Ograniczenia](#ograniczenia)
- [Licencja](#licencja)

## Galeria z produkcji (Śląski Festiwal Nauki)

![Wyjaśnienie decyzji, mapa ciepła EigenCAM z interaktywnym suwakiem porównania i quizem](docs/images/pl-eigencam-heatmap.jpg)

| Karta Odkrywcy (odręczny rysunek uczestnika) | Stanowisko sprzętowe skanera | Oznaczenie stanowiska na ŚFN |
| :---: | :---: | :---: |
| ![Karta Odkrywcy - "Kosmiczny Mruczek Galaktyczny"](docs/images/pl-explorer-card-modal.jpg) | ![Fizyczne stanowisko skanera z kamerą, oświetleniem LED i obiektami testowymi](docs/images/festival-scanner-rig.jpg) | ![Tablica stanowiska Łowcy artefaktów - interaktywna misja z AI](docs/images/festival-stand-sign.jpg) |
| *Karta „Kosmiczny Mruczek Galaktyczny” (+190 XP) wygenerowana na żywo z rysunku kota.* | *Własny statyw z kamerą, doświetleniem LED, strefą skanowania i rekwizytami testowymi.* | *Stanowisko Uniwersytetu Śląskiego w strefie Nauk Ścisłych na ŚFN Katowice.* |

## Zespół

| Osoba | GitHub | Rola projektowa |
| --- | --- | --- |
| Natalia Balicka | [@balickanatalka](https://github.com/balickanatalka) | Technical Lead, Project Manager, Full Stack Developer & AI Engineer |
| Jakub Adamczyk | [@shayneww](https://github.com/shayneww) | Project Initiator, Full Stack Developer (Backend Focus) & Hardware Specialist|
| Zuzanna Jasiak | [@zjasiak](https://github.com/zjasiak) | Marketing & Event Coordinator, Frontend Contributor |

Informacje o autorach są także w [AUTHORS.md](AUTHORS.md) i w sekcji
**Autorzy i licencja** dostępnej w nagłówku aplikacji.

## Wykorzystanie AI przy tworzeniu projektu

Projekt Skaner AI zrealizowano z wykorzystaniem narzędzi generatywnej
sztucznej inteligencji, w tym do tworzenia i modyfikowania kodu źródłowego
oraz dokumentacji. Repozytorium zawiera zatem materiały powstałe z udziałem AI.
Decyzje o przyjęciu i wykorzystaniu tych materiałów podejmuje zespół projektu.

Ta informacja dotyczy procesu realizacji projektu. Modele AI działające
w aplikacji oraz ich ograniczenia opisano w dalszych sekcjach README.
Nota nie zmienia warunków licencji projektu ani komponentów osób trzecich
i nie zastępuje wymaganych informacji o ich autorach i licencjach.

## Przemyślenia po festiwalu

Udział w Śląskim Festiwalu Nauki okazał się dla nas ogromnym sukcesem i świetnym sprawdzianem aplikacji w prawdziwych warunkach produkcyjnych:

- **Skala i zaangażowanie uczestników:** przez całe nasze stanowisko (wraz ze strefą towarzyszącą z plakatami, rysowaniem i naklejkami z wybitnymi naukowcami) przewinęło się kilka tysięcy odwiedzających, a kilkaset osób aktywnie wzięło udział w głównej misji ze skanerem. Wiele osób grało wspólnie (rodzice z dziećmi, nauczyciele z grupami, znajomi), co przełożyło się na blisko 150 zapisanych skanów w rankingu. Dodatkowo odbyliśmy kilkanaście bardzo ciekawych rozmów z osobami technicznymi o architekturze systemu, lokalnych modelach i tym, jak AI działa pod maską.
- **Zaskoczenie niezależnie od wieku:** stanowisko przyciągało nie tylko dzieci, ale też dorosłych, seniorów i pasjonatów technologii. Największą satysfakcję dawały naturalne reakcje w stylu *"o, naprawdę tak to działa?"* czy *"oo, to w taki sposób AI widzi nasze obrazy?"*.
- **Pomyłki i halucynacje jako cenna lekcja:** przy nietypowych przedmiotach model potrafił się pomylić lub wygenerować zabawną halucynację. Dla większości uczestników była to świetna ilustracja tego, że AI nie jest nieomylne, a gdy ktoś pytał *"jak to, przecież AI zawsze dobrze działa?"*, mogliśmy wprost wyjaśnić nasze założenie: celowo nie opieraliśmy skanera o potężny komercyjny model w chmurze, lecz o lekkie modele lokalne (główną rolę gra YOLO, a dopiero potem lokalna Ollama lub Gemini API), żeby pokazać realne możliwości lokalnego AI i nauczyć zdrowego dystansu do jego odpowiedzi.
- **Co zrobiło największą furorę:** oprócz samej mapy ciepła i rozróżniania faktów od halucynacji, absolutnym hitem okazała się cała oprawa stanowiska przygotowana przez Zuzannę Jasiak (certyfikaty odkrywcy, nasze plakaty edukacyjne, wydziałowe naklejki ze słynnymi naukowcami, kartki do rysowania własnych odkryć oraz gotowe pluszaki do skanowania). Ogromnie bawiły też specjalnie „ukosmicznione” przez LLM Karty Odkrywców (np. *"Kosmiczny Mruczek Galaktyczny"* czy po angielsku *"Harmonic Echoes of Xylos"*) oraz elementy grywalizacji: wspólne sprawdzanie rankingu (*"kto jest pierwszy?"*, *"o łał, jestem wysoko!"*), wpisywanie własnej ksywki i przeglądanie odkryć innych uczestników.

### Wnioski na kolejną edycję

Praca na żywo z setkami odwiedzających pokazała też kilka konkretnych rzeczy, które przy następnej edycji zrobilibyśmy jeszcze lepiej:

- **Uproszczenie etapu „Aktywacja neuronów”:** interaktywne klikanie kroków `1 -> 2 -> 3` wydłużało kolejkę i było dla młodszych dzieci najmniej intuicyjne. Znacznie lepiej i szybciej trafiały do wyobraźni mapa ciepła EigenCAM oraz zadanie z odróżnianiem faktów od halucynacji, więc w kolejnej wersji ten etap najpewniej byśmy usunęli.
- **Skupienie na głównej ścieżce zamiast Kącika Odkrywcy:** Kącik Odkrywcy w menu głównym podobał się osobom, które go przetestowały, jednak w pełnym atrakcji środowisku festiwalowym większość odwiedzających od razu przechodziła do sedna - skanowania z AI i wpisu do rankingu. W przyszłości postawilibyśmy jeszcze mocniej na maksymalnie przejrzystą ścieżkę główną.
- **Większa kontrola nad autowyzwalaczem:** automatyczne zdjęcie po 5 sekundach bezruchu robiło świetne, „magiczne” wrażenie, ale gdy chcieliśmy na spokojnie omówić z uczestnikiem wybór jednego z 3 modeli detekcji, natychmiastowy start odliczania po położeniu przedmiotu potrafił przeszkadzać. Prosty przełącznik trybu (auto / ręczny) albo wybór modelu przed aktywacją timera rozwiązałby ten problem idealnie.

## Funkcje

- Dwujęzyczny interfejs (**Polski / English**) przełączany w menu początkowym -
  obejmuje wszystkie komunikaty UI, dwujęzyczne słowniki klas YOLO, narrację TTS
  oraz język generowanych Kart Odkrywców (bez tłumaczenia wcześniej zapisanych
  kart w rankingu).
- Podgląd kamery i automatyczne wykonanie zdjęcia po wykryciu ruchu,
  a następnie ustabilizowaniu obrazu.
- Wybór jednego z trzech detektorów: YOLOv8n, YOLO11n lub YOLOX-Tiny.
- Wynik rozpoznania z etykietą, ramką obiektu i wskaźnikiem pewności.
- Mapa EigenCAM z interaktywnym suwakiem porównania ze zdjęciem i quizem.
- Przewidywanie nazwy przedmiotu oraz zadania o pikselach, warstwach sieci,
  pewności modelu, mapach aktywacji i halucynacjach AI.
- Generowanie kosmicznej nazwy, opisu, rzadkości i fantastycznej mocy znaleziska
  (zarówno dla detekcji YOLO, jak i w ścieżce wizyjnego fallbacku dla obiektów
  spoza 80 klas COCO).
- Lokalna narracja po polsku i angielsku przez Supertonic 3 oraz efekty
  dźwiękowe Web Audio.
- Karty Odkrywców, punkty XP, pseudonimy uczestników i Ranking Odkrywców
  z płynną nawigacją na jednym monitorze i podświetleniem świeżo zeskanowanego
  odkrycia.

### Przebieg misji

1. Rozpocznij misję i udziel przeglądarce dostępu do kamery.
2. Pokaż przedmiot, porusz nim i przytrzymaj nieruchomo do wykonania zdjęcia.
3. Podaj przewidywaną nazwę przedmiotu.
4. Przejdź zadania edukacyjne towarzyszące analizie obrazu.
5. Obejrzyj wynik detekcji, mapę aktywacji i prezentację działania warstw sieci.
6. Odbierz Kartę Odkrywcy, ustaw pseudonim i sprawdź ranking.

Karta jest zapisywana automatycznie po jej pokazaniu, z aktualnym pseudonimem
(domyślnie „Odkrywca”). Formularz pozwala także potwierdzić zapis lub ponowić
nieudaną próbę. Wraz z kartą do rankingu trafia wykonane zdjęcie.

Wynik XP to punkty karty zwrócone przez backend (w przedziałach rzadkości
50-500 XP) oraz maksymalnie **75 XP** bonusu edukacyjnego: **+25 XP** za trafne
przewidywanie przedmiotu (dla wszystkich 80 klas COCO w języku polskim
i angielskim oraz obiektów zidentyfikowanych przez fallback wizyjny) oraz po
**+10 XP** za każde rozwiązane interaktywne zadanie naukowe (do 5 zadań).

## Architektura

| Warstwa | Technologie | Odpowiedzialność |
| --- | --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS | Kamera, przebieg misji, zadania, karty, ranking i odtwarzanie narracji. |
| Backend | Python 3.12, FastAPI, Pydantic | API detekcji, generowanie kart, EigenCAM, synteza mowy i zapis wyników. |
| Analiza obrazu | PyTorch, Ultralytics, LibreYOLO, OpenCV, `grad-cam` | Detekcja obiektów i obliczanie map EigenCAM. |
| Modele językowe | Ollama z Gemma 3, Gemini API | Generowanie opisów i dodatkowa identyfikacja obrazu. |
| Lektor | Supertonic 3, ONNX Runtime | Lokalna synteza mowy (PL i EN). |
| Udostępnianie | Nginx, Docker Compose | Serwowanie frontendu i przekazywanie żądań API do backendu. |
| Dane | JSON i pliki obrazów | Ranking w `leaderboard.json`, zdjęcia w `static/images/`. |

Docker Compose uruchamia trzy usługi: `frontend`, `backend` i `ollama`.
Przeglądarka łączy się z frontendem na porcie 8080. Nginx przekazuje `/api/`
oraz `/static/images/` do backendu. Backend i Ollama nie mają domyślnie
portów opublikowanych na hoście.

### Schemat systemu

```mermaid
flowchart LR
  browser["Przeglądarka: React, kamera i audio"]
  gemini["Gemini API: usługa zewnętrzna"]

  subgraph compose["Lokalny Docker Compose"]
    nginx["frontend: Nginx, port 8080"]

    subgraph backend["backend: Python / FastAPI, port 8000"]
      api["main.py: endpointy i orkiestracja"]
      detector["YOLOv8n / YOLO11n / YOLOX-Tiny"]
      eigencam["EigenCAM: mapa aktywacji"]
      speech["Supertonic 3: synteza WAV"]
      ranking["database.py: zapis i odczyt rankingu"]
    end

    ollama["ollama: Gemma 3, port 11434"]
    data[("Wolumen backend_data")]
    models[("Wolumen ollama_models")]
  end

  browser -->|"HTTP: strona, API, zdjęcia"| nginx
  nginx -->|"HTTP: /api/ i /static/images/"| api
  api -->|"Zdjęcie i wybór modelu"| detector
  api -->|"Zdjęcie i wynik detekcji"| eigencam
  api -->|"Tekst do odczytania"| speech
  api -->|"Karty, pseudonimy i zdjęcia"| ranking
  api -->|"HTTP: opis lub identyfikacja"| ollama
  api -->|"HTTPS: opcjonalny opis lub identyfikacja"| gemini
  ranking -->|"leaderboard.json i static/images/"| data
  speech -->|"Cache modelu i głosów"| data
  ollama -->|"Wagi Gemma"| models
```

Strzałki pokazują kierunek żądań i dostępu do danych; odpowiedzi wracają
do wywołującego. React działa w przeglądarce. Kontener `frontend` serwuje
zbudowane pliki HTML, JavaScript i CSS przez Nginx; Vite jest używany do
budowania i lokalnego rozwoju.

### Przepływ analizy zdjęcia

1. `Scanner.tsx` pobiera obraz z kamery i wykonuje zdjęcie JPEG po wykryciu
   stabilizacji. Przeglądarka wysyła je jako multipart do
   `POST /api/detect`, wraz z identyfikatorem modelu, przewidywaniem uczestnika
   i aktywnym językiem (`lang`).
2. `main.py` wywołuje adapter detektora. `yolo_ai.py` obsługuje YOLOv8n
   i YOLO11n, a `yolox_ai.py` obsługuje YOLOX-Tiny. Wynik zawiera etykiety,
   współrzędne ramek i wskaźniki pewności.
3. Backend wybiera ścieżkę generowania karty lub identyfikacji nieznanego
   przedmiotu. `gemini_ai.py` komunikuje się z Gemini, a `ollama_ai.py`
   z lokalną Ollama. Kolejność prób opisano w sekcji „Modele AI” poniżej.
4. `gradcam_ai.py` przygotowuje mapę EigenCAM. Dla YOLOX korzysta z adaptera
   jego własnych aktywacji; dla pozostałych opcji używa YOLOv8m.
   Przy błędzie mapa może być pominięta.
5. API zwraca JSON zawierający detekcje, kartę i opcjonalną mapę jako data URL.
   Frontend prezentuje wynik oraz zadania edukacyjne. Obliczenia modeli
   odbywają się w backendzie, a zadania i animacje są obsługiwane przez React.
6. Po pokazaniu karty frontend wykonuje osobne żądanie
   `POST /api/leaderboard/add`. `database.py` zapisuje dane karty w JSON
   i zdjęcie w pliku. Widok rankingu pobiera aktualne dane co 5 sekund.

Narracja ma osobną ścieżkę: kolejka `SpeechQueue` w przeglądarce wywołuje
`GET /api/tts`, `tts_ai.py` generuje WAV przez Supertonic 3, a przeglądarka
odtwarza odpowiedź. Kolejka porządkuje wypowiedzi i zmienia ich zakres przy
przejściu między etapami misji. Efekty dźwiękowe są tworzone lokalnie przez
Web Audio.

### Modele AI

| Zastosowanie | Model / identyfikator | Sposób użycia |
| --- | --- | --- |
| Domyślna detekcja | YOLOv8n / `yolov8` | Wagi `yolov8n.pt`; w interfejsie „Księżycowy Zwiadowca”. |
| Alternatywna detekcja | YOLO11n / `yolo11` | Wagi `yolo11n.pt`; w interfejsie „Gwiezdny Odkrywca”. |
| Alternatywna detekcja | YOLOX-Tiny / `yolox_tiny` | Wagi `LibreYOLOXt.pt`; w interfejsie „Kosmiczny Łowca”. |
| EigenCAM dla YOLOv8n i YOLO11n | YOLOv8m | Osobny model `yolov8m.pt`, wspólny dla obu tych ścieżek. |
| EigenCAM dla YOLOX-Tiny | Ten sam model YOLOX-Tiny | Aktywacje przestrzenne warstwy `C3_n4`. |
| Generowanie tekstu i identyfikacja | Gemini 2.5 Flash-Lite | Usługa zewnętrzna, opcjonalny `GEMINI_API_KEY`. |
| Lokalny model językowo-wizyjny | Gemma 3 / `gemma3:4b` | Obsługiwany przez Ollama. |
| Narracja (PL / EN) | Supertonic 3 / `supertonic-3` | Model pobierany przy pierwszym użyciu i przechowywany w wolumenie. |

Zwykła karta jest generowana najpierw przez Gemini, a po błędzie przez Ollama
(w trybie tekstowym po etykiecie YOLO dla szybkiej odpowiedzi). Jeśli detektor
nie rozpozna przedmiotu, backend uruchamia ścieżkę wizyjnego fallbacku
(najpierw przez Ollama ze skalowaniem obrazu do max 512 px, następnie przez
Gemini), która w jednym zapytaniu rozpoznaje obiekt i generuje pełną kosmiczną
Kartę Odkrywcy w wybranym języku. W razie niedostępności obu usług istnieje
prosty opis zastępczy oparty na etykiecie detekcji.

## Uruchomienie przez Docker

### Wymagania

- Git i Docker z obsługą Compose; na Windows Docker Desktop w trybie kontenerów Linux.
- Kamera i przeglądarka z obsługą `getUserMedia`.
- Internet do pierwszego zbudowania obrazów i pobrania modeli.
- Co najmniej 8 GB RAM przydzielone Dockerowi; istniejąca instrukcja zaleca
  12 GB dla większego zapasu. Gemma wymaga kilku GB miejsca na model.

### Szybki start

W PowerShell:

```powershell
git clone https://github.com/shayneww/skaner-ai-sfn.git
Set-Location .\skaner-ai-sfn
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 2400
docker compose ps
```

Otwórz **[http://localhost:8080](http://localhost:8080)**.
Ranking jest pod [http://localhost:8080/leaderboard](http://localhost:8080/leaderboard).
Prawidłowy start oznacza stan `healthy` wszystkich trzech usług.
Po aktualizacji frontendu odśwież stronę przez **Ctrl+F5**.

Budowa backendu wymaga plików `backend/yolov8n.pt`, `backend/yolo11n.pt`
i `backend/yolov8m.pt`, obecnych w śledzonych plikach repozytorium.
YOLOX-Tiny jest pobierany przez `backend/download_yolox.py` podczas budowy,
z przypiętej rewizji i z kontrolą SHA-256. Ollama pobiera Gemma przy pierwszym
starcie, a Supertonic - przy pierwszej syntezie mowy. Ten etap może potrwać.

Szczegółowa obsługa Dockera: [DOCKER.md](DOCKER.md).

### Konfiguracja

Bez własnego `.env` Compose korzysta z wartości domyślnych.
Aby je zmienić, utwórz plik w katalogu głównym projektu, jeśli jeszcze go nie ma:

```powershell
if (-not (Test-Path -LiteralPath .env)) {
    Copy-Item -LiteralPath .env.example -Destination .env
}
```

| Zmienna | Wartość domyślna | Znaczenie |
| --- | --- | --- |
| `FRONTEND_BIND_ADDRESS` | `0.0.0.0` | Adres nasłuchu frontendu; `127.0.0.1` ogranicza dostęp do tego komputera. |
| `FRONTEND_PORT` | `8080` | Port strony na hoście. |
| `OLLAMA_MODEL` | `gemma3:4b` | Model pobierany i obsługiwany przez Ollama. |
| `GEMINI_API_KEY` | pusta wartość | Opcjonalny klucz do Gemini; bez niego backend korzysta ze ścieżki lokalnej. |
| `SUPERTONIC_VOICE` | `F1` | Głos lektora; dostępne `F1`-`F5` oraz `M1`-`M5`. |

Compose czyta główny `.env`, nie `backend/.env`. Nie zapisuj kluczy API
w kodzie ani w repozytorium. Po zmianie konfiguracji ponów `docker compose up -d`.
Zmiana `OLLAMA_MODEL` wymaga modelu zgodnego z używanymi żądaniami,
w tym obsługą obrazu w ścieżce identyfikacji.

### Logi i zatrzymanie

```powershell
docker compose logs --tail 100
docker compose stop
```

Dane rankingu, zdjęcia i cache Supertonic zapisywane są w wolumenie `backend_data`, a modele Ollamy w `ollama_models` (`docker compose stop` oraz `docker compose down` bez flagi `-v` zachowują dane). Więcej poleceń operacyjnych znajduje się w [DOCKER.md](DOCKER.md).

## API

Poniższe ścieżki są dostępne pod adresem frontendu:

| Metoda | Ścieżka | Działanie |
| --- | --- | --- |
| `GET` | `/api/status?lang=pl\|en` | Sprawdzenie odpowiedzi backendu; nie testuje wszystkich modeli. |
| `POST` | `/api/detect?model_name=yolov8` | Analiza zdjęcia: multipart `file`, opcjonalne `user_guess` oraz `lang` (`pl` / `en`). |
| `GET` | `/api/leaderboard` | Pobranie wszystkich zapisanych kart w polu `recent_artifacts` (bez sztywnego limitu 50 wpisów). |
| `POST` | `/api/leaderboard/add` | Zapis karty, pseudonimu, XP i obrazu przekazanego w JSON jako `raw_image_base64`. |
| `GET` | `/api/tts?text=...&lang=pl\|en` | Synteza mowy do WAV (PL / EN); od 1 do 2000 znaków. |
| `GET` | `/static/images/{nazwa}` | Pobranie zapisanego zdjęcia. |

Odpowiedź detekcji zawiera `model`, `detections`, `artifact`
i `explanation_image`. Mapa, jeśli uda się ją wygenerować, jest obrazem
w formacie data URL; w przeciwnym razie ma wartość `null`.

## Praca nad frontendem i testy

W lokalnym środowisku użyj Node.js 24, zgodnie z obrazem Docker:

```powershell
Set-Location .\frontend
npm.cmd ci
npm.cmd run dev
```

Vite kieruje `/api` i `/static/images` do backendu na `localhost:8000`.
Przy takim uruchomieniu trzeba osobno udostępnić backend na tym adresie;
domyślny Compose nie publikuje jego portu. Do obejrzenia całej aplikacji
bez zmiany konfiguracji użyj szybkiego startu przez Docker.

Polecenia sprawdzające frontend, wykonywane z `frontend/`:

```powershell
node --test tests/*.test.mjs
npm.cmd run build
npm.cmd run lint
```

Testy obejmują m.in. punktację, modele, kolejkę narracji, przepływ skanowania,
nawigację nagłówka i elementy prezentacji. Nie zastępują sprawdzenia prawdziwej
kamery, dźwięku ani usług AI.

Testy backendu są w `backend/tests/test_detection.py`. Wymagają bibliotek
backendu, wag wszystkich trzech detektorów i obrazu testowego Ultralytics;
sprawdzają również rzeczywistą detekcję i EigenCAM. Nie są kopiowane do
standardowego obrazu aplikacji. Przykład uruchomienia z katalogu głównego,
po zbudowaniu backendu, z osobnym katalogiem danych testowych:

```powershell
docker compose run --rm --no-deps -e DATA_DIR=/tmp/skaner-tests `
    --volume "${PWD}/backend/tests:/tests:ro" `
    backend python -m unittest discover -s /tests -v
```

## Struktura projektu

| Ścieżka | Zawartość |
| --- | --- |
| `frontend/src/pages/` | Skaner i Ranking Odkrywców. |
| `frontend/src/components/` | Zadania edukacyjne, maskotka, ilustracje i sekcja autorów. |
| `frontend/src/constants/`, `frontend/src/utils/` | Modele, treści misji, tłumaczenia PL/EN (`i18n.ts`), punktacja, narracja i efekty dźwiękowe. |
| `frontend/tests/` | Testy frontendu oparte na `node:test`. |
| `backend/main.py` | Endpointy API i orkiestracja analizy. |
| `backend/yolo_ai.py`, `backend/yolox_ai.py` | Adaptery detektorów. |
| `backend/gradcam_ai.py` | Generowanie map EigenCAM. |
| `backend/gemini_ai.py`, `backend/ollama_ai.py` | Integracje modeli językowych i wizyjnych. |
| `backend/tts_ai.py`, `backend/database.py` | Lektor i zapis rankingu. |
| `backend/download_yolox.py`, `backend/tests/` | Pobieranie przypiętych wag YOLOX i testy backendu. |
| `docker/ollama/`, `compose.yaml` | Uruchamianie usług i przechowywanie modeli. |
| `docs/images/` | Zoptymalizowane zdjęcia ze stanowiska festiwalowego dla obu wersji README. |

## Ograniczenia

- Wskaźnik pewności detektora nie jest gwarancją poprawności ani pomiarem
  dokładności całej aplikacji. Ścieżka identyfikacji przez LLM ustawia
  zastępczą wartość `0.75`; nie jest ona zmierzoną pewnością tego modelu przy braku internetu.
- Sprawdzanie odpowiedzi w zadaniu przewidywania opiera się na dwujęzycznym
  słowniku wszystkich 80 klas COCO (z rozszerzonymi synonimami dla 10 głównych
  kategorii) oraz dopasowaniu etykiety zwróconej przez fallback wizyjny; nie
  ocenia dowolnej odpowiedzi przez osobne zapytanie LLM.
- EigenCAM pokazuje aktywacje, a nie dowód przyczynowy decyzji. Dla YOLOv8n
  i YOLO11n mapa pochodzi z osobnego YOLOv8m. Animacja warstw sieci
  w interfejsie jest ilustracją edukacyjną, nie odczytem wszystkich neuronów.
- Karty zawierają fantastyczne treści generowane przez AI i mogą zawierać błędy.
- Automatyczne zdjęcie opiera się na różnicach między klatkami i bezruchu;
  nie potwierdza semantycznie obecności konkretnego przedmiotu.
- Ranking jest plikiem JSON, bez transakcyjnej bazy danych i mechanizmu
  rozstrzygania równoczesnych zapisów.
- API nie zawiera logowania ani autoryzacji zapisu rankingu; obecna konfiguracja
  jest przeznaczona do lokalnego stanowiska demonstracyjnego.
- Ranking przechowuje zdjęcia i pseudonimy uczestników, a kod nie zawiera
  automatycznej polityki ich usuwania.

## Licencja

Kod autorstwa zespołu jest udostępniany na **GNU AGPL-3.0-only**,
z dodatkowym wymogiem zachowania informacji o autorach na podstawie punktu 7(b).
Pełny tekst: [LICENSE](LICENSE). Dodatkowe warunki: [NOTICE](NOTICE).

AGPL pozwala kopiować, modyfikować i wykorzystywać kod komercyjnie zgodnie
z jej warunkami, w tym obowiązkami dotyczącymi źródeł i oznaczeń autorstwa.
Biblioteki, modele, logo i pozostałe cudze zasoby zachowują własne prawa
i warunki - szczegóły w [MODEL-LICENSES.pl.md](MODEL-LICENSES.pl.md).
