```yaml
file: START-HERE.pl.md
brief: Pobranie właściwej gałęzi, uruchomienie na laptopie i codzienna praca z Git.
updated: 2026-10-19
```

# Skaner AI — instrukcja dla osoby dołączającej do projektu

Instrukcja dotyczy Windows i PowerShella. Pokazuje uruchamianie przez Docker, edycję plików oraz zapisywanie i wysyłanie zmian na GitHub. Nie trzeba mieć takiej samej nazwy użytkownika ani dysku jak autor projektu.

**Pobierz osobną gałąź autora `feature/docker-supertonic-cosmic-ui`, a nie domyślną `main`.** To na niej oparta jest ta instrukcja. Jej obecność na GitHubie sprawdzono 19.10.2026; wskazywała commit `665cd3b`. Z czasem numer commita może się zmienić.

Repozytorium: <https://github.com/shayneww/skaner-ai-sfn>.

## 1. Co uruchamiasz

To edukacyjna aplikacja: kamera fotografuje przedmiot, AI go rozpoznaje, a aplikacja prowadzi przez zadania i tworzy kartę odkrywcy z punktami. Jest też ranking.

Docker uruchamia trzy usługi:

| Usługa | Rola |
| --- | --- |
| `frontend` | Interfejs React/TypeScript, udostępniany przez Nginx pod `http://localhost:8080`. |
| `backend` | Python/FastAPI: rozpoznawanie YOLO, mapa EigenCAM, generowanie karty, ranking i polski lektor Supertonic 3. |
| `ollama` | Lokalny model językowy `gemma3:4b`, używany, gdy Gemini nie jest dostępne. |

Nie potrzeba fizycznego skanera — wystarczy kamera laptopa lub kamera USB. Ten wariant Dockera używa CPU; dedykowana karta graficzna nie jest wymagana. Bez klucza Google Gemini aplikacja korzysta z lokalnej Ollamy.

## 2. Przygotuj laptop — jednorazowo

1. Przygotuj konto GitHub. Poproś właściciela repozytorium o dostęp do odczytu, jeżeli jest prywatne, oraz prawo zapisu, żeby móc wysyłać własne gałęzie. Przyjmij zaproszenie na swoim koncie.
2. Zainstaluj **Git for Windows** z <https://git-scm.com/downloads/win>. Jeżeli instalator oferuje Git Credential Manager, pozostaw go włączonego — ułatwia logowanie do GitHuba.
3. Zainstaluj **Docker Desktop** zgodnie z [oficjalną instrukcją Windows](https://docs.docker.com/desktop/setup/install/windows-install/). Użyj kontenerów Linux i zaplecza WSL 2. Wymagania systemowe sprawdź na tej stronie dla swojego laptopa; konfigurację WSL opisuje też [dokumentacja Dockera](https://docs.docker.com/desktop/features/wsl/).
4. Jeżeli instalator zgłasza brak WSL lub wirtualizacji, dokończ wskazaną konfigurację i zrestartuj komputer. Na laptopie służbowym może być potrzebna pomoc administratora.
5. Zainstaluj edytor kodu, np. Visual Studio Code, albo używaj innego edytora, który znasz.
6. Uruchom Docker Desktop i poczekaj, aż silnik zacznie działać. Po instalacji programów otwórz nowy PowerShell.

Na potrzeby tego projektu przeznacz co najmniej 8 GB pamięci dla środowiska Dockera; 12 GB daje większy zapas. To zalecenie projektu, nie gwarancja płynności. Na laptopie z 16 GB RAM może być ciasno przy wielu otwartych programach. Przygotuj kilkadziesiąt GB wolnego miejsca jako zapas na obrazy, zależności, modele i cache budowania. Pierwszy start wymaga internetu i pobiera kilka GB danych; może potrwać długo.

Sprawdź narzędzia w PowerShellu:

```powershell
git --version
docker --version
docker compose version
docker info
```

Pierwsze trzy polecenia powinny pokazać wersje, a ostatnie informacje o działającym silniku. Jeżeli `docker info` zgłasza brak połączenia, najpierw uruchom lub napraw Docker Desktop.

**Do samego uruchomienia przez Docker nie instaluj osobno Pythona, Node.js ani Ollamy.** Odpowiednie środowiska są w kontenerach. Node.js będzie opcjonalnie potrzebny do lokalnych kontroli frontendu w punkcie 9.

## 3. Pobierz dokładnie gałąź autora

Otwórz PowerShell. Wpisuj polecenia bez oznaczenia `PS>` i bez znaczników bloków kodu. W razie błędu nie przechodź dalej, dopóki nie wyjaśnisz przyczyny.

Przykładowy katalog roboczy to `C:\projekty`. Możesz wybrać inną lokalizację; później konsekwentnie używaj swojej ścieżki. Najlepiej pracować poza folderem synchronizowanym przez OneDrive.

```powershell
New-Item -ItemType Directory -Path C:\projekty -Force
Set-Location -LiteralPath C:\projekty
git clone --branch feature/docker-supertonic-cosmic-ui https://github.com/shayneww/skaner-ai-sfn.git
Set-Location -LiteralPath C:\projekty\skaner-ai-sfn
git branch --show-current
git status
```

Oczekiwana nazwa gałęzi: `feature/docker-supertonic-cosmic-ui`. `git status` powinien informować o czystym katalogu roboczym. W katalogu muszą być m.in. `compose.yaml`, `backend` i `frontend`.

`git clone` wykonujesz tylko raz. Na kolejne dni zostaje ten sam folder. Nie pobieraj projektu jako ZIP, jeżeli chcesz wygodnie commitować i pobierać aktualizacje — ZIP nie zawiera historii ani konfiguracji Git.

Jeżeli GitHub poprosi o logowanie, użyj własnego konta. Przy logowaniu HTTPS przez przeglądarkę postępuj według komunikatów Git Credential Manager. Hasło do konta GitHub nie służy jako hasło do operacji Git przez HTTPS; przy ręcznej autoryzacji stosuje się token. Zobacz [zasady połączeń z repozytorium na GitHubie](https://docs.github.com/en/get-started/git-basics/about-remote-repositories). Nie wpisuj tokena w adres repozytorium ani w pliki projektu.

Jeżeli folder już istnieje, nie usuwaj go automatycznie i nie klonuj do środka kolejnej kopii. Najpierw sprawdź w nim `git status`, `git remote -v` i `git branch --show-current`. Zabezpiecz istniejące zmiany przed przełączaniem gałęzi.

## 4. Ustaw lokalną konfigurację

Wszystkie kolejne polecenia Docker uruchamiaj z głównego katalogu projektu, czyli tego z `compose.yaml`.

Przy pierwszej instalacji skopiuj przykład konfiguracji:

```powershell
Copy-Item -LiteralPath .env.example -Destination .env
```

Wykonaj to tylko wtedy, gdy nie masz jeszcze `.env`, żeby nie nadpisać własnych ustawień. W edytorze otwórz `.env` w głównym katalogu projektu. Na początek możesz użyć:

```dotenv
FRONTEND_BIND_ADDRESS=127.0.0.1
FRONTEND_PORT=8080
OLLAMA_MODEL=gemma3:4b
GEMINI_API_KEY=
SUPERTONIC_VOICE=F1
```

Adres `127.0.0.1` udostępnia stronę tylko na Twoim laptopie. W przykładzie repozytorium jest `0.0.0.0`, które pozwala także na dostęp z innych urządzeń, jeśli zapora go przepuści. Do pracy lokalnej używaj `127.0.0.1`.

`GEMINI_API_KEY` może zostać pusty. Jeśli otrzymasz własny klucz, wpisz go tylko do lokalnego `.env`; wtedy backend najpierw spróbuje Google Gemini. Klucz może wiązać się z limitami lub opłatami konta dostawcy. Nie kopiuj klucza autora i nie umieszczaj go w commitach ani zrzutach ekranu.

Compose czyta **główny `.env`**, a nie `backend/.env`. Plik `.env` jest ignorowany przez Git. `SUPERTONIC_VOICE` przyjmuje głosy `F1`–`F5` lub `M1`–`M5`. Na początek nie zmieniaj modelu Ollamy.

## 5. Pierwsze uruchomienie

Upewnij się, że Docker Desktop działa, a następnie:

```powershell
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 2400
docker compose ps
```

Pierwsze polecenie sprawdza konfigurację. Drugie buduje obrazy, tworzy kontenery, pobiera model Ollamy i czeka na gotowość. Limit czekania wynosi 2400 sekund, czyli 40 minut; to limit, nie przewidywany czas. Backend startuje po gotowości Ollamy, a frontend po gotowości backendu.

W `docker compose ps` powinny być trzy działające usługi: `frontend`, `backend`, `ollama`, ze stanem `healthy`. W razie błędu lub timeoutu sprawdź logi — timeout sam w sobie nie mówi, czy nadal trwa pobieranie, czy wystąpił błąd.

Otwórz w przeglądarce:

- aplikacja: <http://localhost:8080>;
- ranking: <http://localhost:8080/leaderboard>;
- prosty status API: <http://localhost:8080/api/status>.

Status powinien zwrócić JSON z komunikatem o połączeniu. Backend i Ollama nie mają w tej konfiguracji osobnych portów udostępnionych laptopowi; przeglądarka komunikuje się z API przez frontend. Nie oczekuj strony pod `localhost:8000`.

## 6. Sprawdź działanie aplikacji

1. Otwórz stronę główną i zezwól przeglądarce na kamerę. Zamknij programy, które mogą ją blokować.
2. Połóż jeden przedmiot w dobrze oświetlonym kadrze, np. butelkę.
3. Rozpocznij misję. Tryb automatyczny reaguje na ruch, a następnie około 5 sekund bezruchu. Możesz też użyć przycisków „Zrób zdjęcie” i „Uruchom Skaner AI”.
4. Odpowiadaj na pytania i przechodź przez zadania. Niektóre etapy czekają na Twoją odpowiedź — samo oczekiwanie nie przesunie całej misji do końca.
5. Sprawdź wynik rozpoznania, kartę i mapę obszarów obrazu. Na CPU generowanie może potrwać.
6. Sprawdź lektora. Przy pierwszym odczycie backend pobiera modele Supertonic 3; do tego również potrzebny jest internet. Brak dźwięku nie musi oznaczać awarii całej aplikacji.
7. Wpisz pseudonim i zapisz wynik. Obecny kod ma też automatyczny zapis po około 120 sekundach od pokazania karty, jeżeli wcześniej nie zapisano jej ręcznie.
8. Otwórz ranking i sprawdź nowy wpis.

Kamera działa najprościej przez `localhost`. Dostęp przez zwykły adres HTTP innego komputera może być blokowany przez przeglądarkę; poza localhost potrzebne jest HTTPS. „Nieznany artefakt” może oznaczać nierozpoznany przedmiot, a nie wadliwą instalację.

Zdjęcie jest wysyłane do backendu na Twoim laptopie, a przy zapisie rankingu może zostać zapisane w jego danych. Do Gemini wysyłana jest tekstowa etykieta rozpoznanego przedmiotu, a nie samo zdjęcie. Projekt nie ma logowania i kontroli dostępu do rankingu; używaj go lokalnie zgodnie z powyższą konfiguracją.

## 7. Uruchamianie i zatrzymywanie na co dzień

Po ponownym włączeniu laptopa uruchom Docker Desktop, otwórz PowerShell i wpisz:

```powershell
Set-Location -LiteralPath C:\projekty\skaner-ai-sfn
docker compose up -d --wait --wait-timeout 2400
docker compose ps
```

Otwórz `http://localhost:8080`. Nie musisz ponownie klonować repozytorium ani kopiować `.env`.

Zatrzymanie bez usuwania kontenerów i danych:

```powershell
docker compose stop
```

Zatrzymanie i usunięcie kontenerów oraz sieci projektu, z zachowaniem wolumenów:

```powershell
docker compose down
```

**Nie dodawaj `-v` do `down`, jeśli chcesz zachować ranking i pobrane modele.** Nie usuwaj też wolumenów projektu w Docker Desktop. Po zamknięciu samej karty przeglądarki kontenery nadal mogą pracować i zużywać zasoby.

## 8. Gdzie edytować pliki

Otwórz w edytorze cały folder `C:\projekty\skaner-ai-sfn`. Zapisuj pliki jako UTF-8, żeby zachować polskie znaki. Nie edytuj plików wewnątrz kontenera — zmiany rób w pobranym repozytorium.

| Plik lub katalog | Co tam zmieniasz |
| --- | --- |
| `frontend/src/pages/Scanner.tsx` | Ekran skanera, kamera, przebieg misji i zapis wyniku. |
| `frontend/src/pages/Leaderboard.tsx` | Ekran rankingu. |
| `frontend/src/components/ScienceChallenge.tsx` | Zadania edukacyjne i bonusy XP. |
| `frontend/src/components/ScienceIllustration.tsx` | Ilustracje SVG zadań. |
| `frontend/src/components/CosmicGuide.tsx` | Animowany przewodnik. |
| `frontend/src/constants/scanner.ts` | Teksty etapów, komunikaty i część ustawień czasowych. |
| `frontend/src/utils/scanner.ts` | Funkcje pomocnicze i tłumaczenia etykiet obiektów. |
| `frontend/src/utils/tts.ts` | Odtwarzanie lektora. |
| `frontend/src/types/scanner.ts` | Typy danych TypeScript. |
| `frontend/src/index.css` | Kolory, układ, rozmiary, style i animacje. |
| `frontend/src/App.tsx`, `frontend/src/main.tsx` | Trasy aplikacji i uruchomienie Reacta. |
| `frontend/src/assets/` | Zasoby graficzne, obecnie logo SVG. |
| `frontend/index.html` | Dokument HTML, m.in. tytuł strony. |
| `frontend/package.json`, `frontend/package-lock.json` | Zależności i polecenia npm; lockfile zapewnia powtarzalną instalację. |
| `frontend/vite.config.ts` | Budowanie Vite i proxy serwera deweloperskiego. |
| `frontend/tsconfig*.json`, `frontend/eslint.config.js` | Kontrole TypeScript i ESLint. |
| `frontend/nginx.conf` | Serwowanie strony i przekazywanie żądań do backendu w Dockerze. |
| `backend/main.py` | Endpointy API i połączenie kolejnych etapów analizy. |
| `backend/yolo_ai.py` | Rozpoznawanie obiektów przez YOLO. |
| `backend/gradcam_ai.py` | Mapa EigenCAM na osobnym modelu YOLO. |
| `backend/gemini_ai.py`, `backend/ollama_ai.py` | Polecenia dla modeli i generowanie kart. |
| `backend/tts_ai.py` | Generowanie polskiego dźwięku. |
| `backend/database.py` | Ranking JSON i zapis zdjęć; lista zachowuje ostatnie 50 wpisów. |
| `backend/requirements.txt` | Wersje bibliotek Pythona. |
| `backend/*.pt` | Trzy binarne pliki modeli YOLO, obecne w tej gałęzi; nie edytuj ich tekstowo. |
| `compose.yaml` | Trzy kontenery, sieć, porty, zmienne i wolumeny. |
| `frontend/Dockerfile`, `backend/Dockerfile` | Budowanie środowisk aplikacji. |
| `docker/ollama/` | Obraz Ollamy oraz skrypt startu i pobierania modelu. |
| `frontend/.dockerignore`, `backend/.dockerignore` | Pliki dopuszczane do kontekstu budowania obrazów. |
| `.env.example`, `.gitignore`, `.gitattributes` | Przykład ustawień, ignorowane pliki i zakończenia linii skryptów. |
| `DOCKER.md` | Krótka techniczna instrukcja uruchomienia. |

### Jak zobaczyć zmiany po edycji

Konfiguracja Compose nie montuje źródeł z laptopa do kontenerów. **Samo zapisanie pliku i odświeżenie strony nie aktualizuje uruchomionego obrazu.**

Po zapisaniu zmiany interfejsu:

```powershell
docker compose up -d --build --wait --wait-timeout 2400 frontend
```

Po zmianie backendu:

```powershell
docker compose up -d --build --wait --wait-timeout 2400 backend
```

Po zmianach w kilku częściach lub konfiguracji:

```powershell
docker compose up -d --build --wait --wait-timeout 2400
```

Compose może też sprawdzić lub uruchomić zależności wskazanej usługi. Po pomyślnym zakończeniu odśwież stronę; przy starym wyglądzie użyj `Ctrl+F5`. Po zmianie `.env` wykonaj `docker compose up -d --wait --wait-timeout 2400`; samo `restart` nie wczytuje nowej konfiguracji kontenera.

## 9. Sprawdzenie zmian przed commitem

Minimum: przebuduj zmienioną usługę, sprawdź `docker compose ps`, status API i zmienioną funkcję w przeglądarce. Po zmianach przebiegu misji przejdź całą misję, sprawdź lektora i zapis do rankingu. Zielony status kontenera nie potwierdza wszystkich funkcji AI.

Do częstej pracy nad frontendem zainstaluj opcjonalnie **Node.js 24 LTS**, zgodny z główną wersją obrazu frontendu, z [oficjalnej strony pobierania](https://nodejs.org/en/download). Otwórz nowy PowerShell i sprawdź `node --version` oraz `npm.cmd --version`.

Następnie z głównego katalogu projektu:

```powershell
Set-Location -LiteralPath frontend
npm.cmd ci
npm.cmd run lint
npm.cmd run build
Set-Location -LiteralPath ..
```

`npm.cmd` omija typowy problem blokowania `npm.ps1` przez politykę PowerShella. `npm ci` instaluje wersje z lockfile; uruchom je na początku i po zmianie zależności. `lint` sprawdza reguły kodu, a `build` kompilację TypeScript i wynikową stronę. Błąd należy wyjaśnić przed wysłaniem zmian. Repozytorium nie definiuje skryptu `npm test`.

`npm run dev` istnieje, ale jego proxy oczekuje backendu na `localhost:8000`, którego obecny Compose nie wystawia. Dlatego ta instrukcja używa przebudowy kontenerów do podglądu całej aplikacji. Samo uruchomienie Vite obok tego Compose nie zapewni działającego API.

## 10. Skonfiguruj autora commitów — jednorazowo

Z głównego katalogu projektu wpisz własne dane, zastępując przykładowe wartości:

```powershell
git config user.name "Twoje imię i nazwisko"
git config user.email "twoj-adres@example.com"
git config --get user.name
git config --get user.email
```

Adres powinien odpowiadać Twojemu kontu GitHub albo adresowi `noreply` z ustawień GitHuba. Polecenia bez `--global` dotyczą tylko tego repozytorium. Dane autora commita nie nadają prawa do wysyłania zmian — do tego potrzebne są dostęp do repozytorium i logowanie.

## 11. Utwórz własną gałąź na podstawie gałęzi autora

Zanim rozpoczniesz edycję, sprawdź czystość katalogu i zaktualizuj gałąź bazową:

```powershell
git status
git switch feature/docker-supertonic-cosmic-ui
git pull --ff-only origin feature/docker-supertonic-cosmic-ui
git switch -c kolezanka/zmiana-tekstow
git branch --show-current
```

To przykład nazwy. Dla kolejnego zadania wybierz inną, np. `kolezanka/poprawa-rankingu`. Własna gałąź zawiera kod z osobnej gałęzi autora i pozwala przekazać zmiany do sprawdzenia bez bezpośredniego modyfikowania jego gałęzi. Na istniejącą własną gałąź wracasz przez `git switch kolezanka/zmiana-tekstow`, bez `-c`.

## 12. Zapisz pliki, zrób commit i wyślij zmiany

Są trzy różne kroki:

| Czynność | Efekt |
| --- | --- |
| `Ctrl+S` w edytorze | Zapisuje plik na laptopie. |
| `git commit` | Zapisuje wybrane zmiany w lokalnej historii Git. |
| `git push` | Wysyła commity na GitHub. |

Przykład: zmień tekst w `frontend/src/constants/scanner.ts`, zapisz plik, przebuduj frontend i sprawdź zmianę w aplikacji. Następnie:

```powershell
git status
git diff
git add frontend/src/constants/scanner.ts
git diff --cached
git commit -m "Popraw teksty etapów skanowania"
git push -u origin kolezanka/zmiana-tekstow
git status
```

Do `git add` wpisuj pliki, które faktycznie zmieniłaś i chcesz zapisać. Jeśli poprawiasz także CSS, dodaj osobno `git add frontend/src/index.css`. Nowe pliki zobaczysz w `git status`; zwykłe `git diff` nie pokaże jeszcze ich treści, ale po dodaniu pokaże je `git diff --cached`.

Przed commitem przeczytaj zmiany z `git diff --cached`. Nie dodawaj kluczy, lokalnego `.env`, zdjęć uczestników, danych rankingu, `node_modules` ani zbudowanego `dist`. Ignorowanie plików pomaga, ale nie zastępuje sprawdzenia zawartości commita. Nie używaj wymuszonego dodawania `git add -f` bez konkretnego powodu.

`-u` przy pierwszym wysłaniu ustawia powiązanie z gałęzią na GitHubie. Przy kolejnych commitach na tej samej gałęzi wystarczy:

```powershell
git push
```

Jeśli zmieniasz już dodany plik ponownie przed commitem, wykonaj `git add` jeszcze raz, aby objąć także ostatnią edycję. Jeśli omyłkowo dodałaś plik do commita, możesz wycofać samo dodanie poleceniem `git restore --staged SCIEZKA_PLIKU`; plik na dysku zachowa zmiany. Zastąp `SCIEZKA_PLIKU` prawdziwą ścieżką.

## 13. Przekaż zmiany autorowi — Pull Request

Po `git push` otwórz repozytorium na GitHubie i wybierz utworzenie Pull Requesta, np. „Compare & pull request”.

- **base:** `feature/docker-supertonic-cosmic-ui`;
- **compare:** Twoja gałąź, np. `kolezanka/zmiana-tekstow`.

Sprawdź szczególnie `base`, bo GitHub może podpowiedzieć `main`. Opisz krótko, co zmieniłaś i jak to sprawdziłaś, np. „Poprawiono komunikaty. Przebudowano frontend, wykonano pełną misję i zapis do rankingu”. Wyślij autorowi link do PR. Dalsze commity i `git push` na tej samej gałęzi automatycznie uzupełniają ten PR.

Jeżeli właściciel wyraźnie ustali pracę bezpośrednio na jego gałęzi, stosuj uzgodniony sposób współpracy. Domyślna ścieżka tej instrukcji to własna gałąź i PR do jego osobnej gałęzi.

## 14. Pobieraj aktualizacje bez utraty swojej pracy

Zawsze zacznij od `git status`. Przed przełączaniem i łączeniem gałęzi zapisz własną pracę w commicie albo świadomie odłóż ją przez `git stash`. Dla początkującej osoby prostszy jest commit na własnej gałęzi. Nie używaj poleceń usuwających lokalne zmiany, aby „naprawić” komunikat Git.

Jeżeli kontynuujesz istniejącą własną gałąź i chcesz włączyć nowe zmiany autora:

```powershell
git switch kolezanka/zmiana-tekstow
git pull --ff-only
git fetch origin
git merge origin/feature/docker-supertonic-cosmic-ui
```

Pierwszy `pull` zakłada, że gałąź została wcześniej wysłana z `-u`. Jeśli jeszcze nie była wysłana, pomiń ten krok. `merge` łączy aktualizacje autora z Twoją pracą. Może otworzyć edytor opisu commita — zapisz domyślny opis i zamknij edytor.

Jeśli wystąpi konflikt, Git wskaże pliki. Otwórz je, uzgodnij poprawną treść, usuń znaczniki `<<<<<<<`, `=======`, `>>>>>>>`, zapisz i dodaj rozwiązane pliki przez `git add`, a następnie wykonaj `git commit`. W razie wątpliwości poproś autora o pomoc; jeśli nie chcesz teraz kontynuować tego łączenia, `git merge --abort` przerywa trwający merge. Powyższy proces zakładał czysty katalog przed jego rozpoczęciem.

Po aktualizacji przebuduj aplikację, przetestuj i wyślij swoją gałąź przez `git push`. Sam `git pull` nie aktualizuje obrazów Dockera.

Po zakończeniu zadania i przyjęciu PR zacznij następne zadanie od aktualnej gałęzi autora i utwórz nową własną gałąź, jak w punkcie 11.

## 15. Co jest zapisywane i gdzie

| Rodzaj danych | Miejsce | Czy `git push` przenosi je na inny laptop? |
| --- | --- | --- |
| Kod i konfiguracja projektu | Pliki śledzone przez Git | Tak, po commicie i pushu. |
| Lokalny klucz i ustawienia | Główny `.env` | Nie. |
| Ranking i zdjęcia | Wolumen Docker `backend_data`, w kontenerze `/data/leaderboard.json` i `/data/static/images` | Nie. |
| Cache głosów Supertonic | Ten sam wolumen, `/data/supertonic3` | Nie. |
| Model Ollamy | Wolumen Docker `ollama_models` | Nie. |

Rzeczywiste nazwy wolumenów zwykle zawierają prefiks nazwy projektu Compose. Nowy laptop dostaje własny ranking i własne modele. Stary ranking z ręcznie uruchamianego backendu nie jest automatycznie importowany. Lista JSON zachowuje 50 najnowszych wpisów; starsze zdjęcia nie są przy tym automatycznie kasowane.

Przebudowa kontenerów nie powinna usuwać tych wolumenów. Zmiana nazwy folderu lub nazwy projektu Compose może jednak spowodować użycie nowego zestawu wolumenów — dlatego zachowuj stały katalog roboczy.

Jeśli chcesz dodatkowo zachować kopię rankingu i zdjęć, z głównego katalogu projektu wykonaj przy działającym backendzie:

```powershell
New-Item -ItemType Directory -Path ..\skaner-backup -Force
docker compose cp backend:/data/leaderboard.json ..\skaner-backup\leaderboard.json
docker compose cp backend:/data/static ..\skaner-backup\static
```

W czasie kopiowania nikt nie powinien dodawać wyników. To prosta kopia plików rankingu i zdjęć, nie pełny backup całego Dockera ani modeli. Wykonuj ją do nowego lub pustego katalogu, żeby uniknąć mieszania starszych kopii. Trzymaj ją poza repozytorium. Commit kodu nie zastępuje takiej kopii danych.

## 16. Najczęstsze problemy

| Problem | Co sprawdzić |
| --- | --- |
| `git` lub `docker` nie jest rozpoznawany | Instalacja narzędzia, nowy PowerShell po instalacji, dostępność programu w PATH. |
| `Repository not found` | Dokładny adres, logowanie na właściwe konto, przyjęte zaproszenie i dostęp do repozytorium. |
| `Permission denied` / HTTP 403 przy pushu | Prawo zapisu i poprawne konto GitHub; samo klonowanie nie nadaje uprawnień. |
| `Remote branch ... not found` | Wpisana dokładnie nazwa `feature/docker-supertonic-cosmic-ui`; nie zastępuj jej automatycznie `main`. |
| Nie działa połączenie z Dockerem | Uruchomiony Docker Desktop, kontenery Linux, WSL 2; szczegóły z `docker info`. |
| Build nie znajduje plików `.pt` | Czy jesteś na właściwej gałęzi i masz trzy modele w `backend`; można sprawdzić `git ls-files backend/*.pt`. Są śledzone w tej gałęzi mimo reguły ignorowania nowych `.pt`. |
| Pierwsze uruchomienie trwa długo | Logi `ollama` i `backend`, internet, wolne miejsce, pamięć. |
| Kontener `unhealthy` lub timeout | Logi konkretnej usługi; nie kasuj wolumenów jako pierwszego rozwiązania. |
| Port 8080 jest zajęty | Ustaw `FRONTEND_PORT=8081` w `.env`, ponów `docker compose up -d --wait --wait-timeout 2400`, otwórz `http://localhost:8081`. |
| Strona jest, ale kamera nie działa | `localhost`, zgoda na kamerę w przeglądarce i Windows, inne programy używające kamery. |
| Brak głosu | Pierwsze pobranie modeli Supertonic, logi backendu, głośność i ograniczenia odtwarzania w przeglądarce. |
| Widzę starą wersję po edycji | Zapis pliku, przebudowa właściwej usługi, właściwy adres, `Ctrl+F5`. |
| `npm.ps1 cannot be loaded` | Użyj `npm.cmd`, jak w punkcie 9; nie trzeba zmieniać globalnej polityki skryptów. |
| `push rejected` / `non-fast-forward` | Na własnej gałęzi i z czystym katalogiem pobierz zmiany przez `git pull --no-rebase`, rozwiąż ewentualne konflikty, sprawdź wynik i ponów push. Nie używaj `--force`. |
| `pull --ff-only` nie może kontynuować | Historie się rozeszły. Sprawdź `git status` i uzgodnij merge; nie resetuj swoich commitów. |

Polecenia diagnostyczne uruchamiane z głównego katalogu:

```powershell
docker compose ps
docker compose logs --tail 100 frontend
docker compose logs --tail 100 backend
docker compose logs --tail 100 ollama
```

Podgląd na żywo: `docker compose logs -f backend`. Zakończ go przez `Ctrl+C` — zatrzymuje podgląd, nie kontener działający w tle. Przed przekazaniem logów usuń ewentualne dane prywatne i klucze.

## 17. Lista na koniec dnia

- Zapisane pliki w edytorze.
- Sprawdzona zmiana w aplikacji po przebudowie odpowiedniej usługi.
- Przejrzane `git status` oraz zmiany przygotowane do commita.
- Zrobiony commit i udany `git push` na własną gałąź.
- Pull Request ma jako bazę `feature/docker-supertonic-cosmic-ui`.
- W razie potrzeby zapisano osobną kopię danych rankingu.
- Kontenery zatrzymane przez `docker compose stop`, jeżeli kończysz pracę.

## Zakres sprawdzenia tej instrukcji

Instrukcja powstała na podstawie kodu backendu i frontendu, plików budowania, konfiguracji Compose, zależności, reguł ignorowania i aktualnej listy gałęzi na GitHubie. Polecenia są przeznaczone dla tej gałęzi. Nie jest to potwierdzenie instalacji na laptopie odbiorczyni: pierwszy build, dostępne zasoby, uprawnienia GitHub i zgody kamery trzeba sprawdzić na jej komputerze.
