```yaml
file: MODEL-LICENSES.pl.md
updated: 2026-11-30
scope: licencja kodu projektu, modele detekcji i zależności
```

# Licencja kodu projektu

Kod autorstwa zespołu projektu jest udostępniany na GNU AGPL w wersji 3
([LICENSE](LICENSE)), z dodatkowym wymogiem zachowania informacji o autorach
na podstawie punktu 7(b), opisanym w [NOTICE](NOTICE).
Lista autorów znajduje się w [AUTHORS.md](AUTHORS.md) oraz w sekcji
„Autorzy i licencja” dostępnej w nagłówku skanera i rankingu.
Warunek ten nie zabrania kopiowania, modyfikacji ani komercyjnego wykorzystania
zgodnego z AGPL. Pełny tekst AGPL pozostaje niezmieniony.

Licencja kodu projektu nie zastępuje licencji cudzych bibliotek, modeli i zasobów.
Nie udziela praw do logo Uniwersytetu Śląskiego ani innych cudzych oznaczeń.
Przed udostępnieniem trzeba potwierdzić prawa do grafik, w tym maskotki.

Przy wdrożeniu należy zapewnić dostęp do źródeł odpowiadających udostępnianej
wersji. Sam link do repozytorium nie wystarczy, jeśli nie zawiera ono tej wersji.
Zmieniając repozytorium lub publikując fork, trzeba zaktualizować link w
`frontend/src/components/AuthorsNotice.tsx`. Pliki tekstów prawnych w
`frontend/src/legal/` są kopiami `LICENSE` i `NOTICE`, dołączanymi do frontendu
także przy budowie obrazu Docker; przy zmianie NOTICE trzeba uaktualnić obie kopie.

Supertonic 3 używany w `backend/tts_ai.py` ma oddzielne warunki:
[biblioteka Python](https://pypi.org/project/supertonic/1.3.1/) jest na MIT,
a [model](https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE)
na OpenRAIL-M, z ograniczeniami użycia i obowiązkami przy udostępnianiu.
Gemma 3 używana przez Ollama podlega
[Gemma Terms of Use](https://ai.google.dev/gemma/terms).

# Modele detekcji

| Identyfikator API | Nazwa w selektorze | Wagi | Licencja |
| --- | --- | --- | --- |
| `yolov8` | Księżycowy Zwiadowca | `yolov8n.pt` | istniejący stos Ultralytics, AGPL-3.0 / Enterprise |
| `yolo11` | Gwiezdny Odkrywca | `yolo11n.pt` | istniejący stos Ultralytics, AGPL-3.0 / Enterprise |
| `yolox_tiny` | ☄️ Kosmiczny Łowca | `LibreYOLOXt.pt` | kod YOLOX Apache-2.0, wrapper LibreYOLO MIT, wagi Apache-2.0 |

Istniejące modele Ultralytics pozostają na życzenie użytkownika. Dodanie
YOLOX nie zmienia licencji całego obecnego stosu: backend nadal importuje
Ultralytics, a dotychczasowa ścieżka EigenCAM używa osobnego `yolov8m.pt`.
Zasady Ultralytics: [oficjalna strona licencji](https://www.ultralytics.com/license).

## Pochodzenie YOLOX-Tiny

- Kod oryginalny: [Megvii YOLOX, Apache-2.0](https://github.com/Megvii-BaseDetection/YOLOX/blob/main/LICENSE).
- Użyty pakiet: `libreyolo==1.6.0`, [MIT](https://github.com/LibreYOLO/libreyolo/blob/release/LICENSE).
  [Third-party notices](https://github.com/LibreYOLO/libreyolo/blob/release/THIRD_PARTY_NOTICES.txt)
  identyfikują kod rodziny YOLOX jako Apache-2.0.
- [Karta konkretnych wag](https://huggingface.co/LibreYOLO/LibreYOLOXt): Apache-2.0;
  wydawca deklaruje wyłącznie zmianę nazw kluczy, bez zmiany wyuczonych parametrów.
- Przypięta rewizja: `b997410664bf765b74c3209b2d4be8e9d27a5cf6`.
- Plik: `LibreYOLOXt.pt`, 40 759 619 bajtów.
- SHA-256: `c8ec4707f96b6ec999db7ae799d520989045bf67eee86aafcccd33be58f7f28a`.

`backend/download_yolox.py` pobiera ten plik i dokumenty `LICENSE`, `NOTICE`,
`README.md` podczas budowy. Niezgodna suma kontrolna przerywa build.
Dokumenty są dostępne w obrazie pod `/app/licenses/yolox_tiny/`.
Nie dodajemy wag do Git. Runtime wymaga lokalnego pliku i nie pobiera go przez API.
Dla uruchomienia bez Dockera: `python backend/download_yolox.py`.

## Dodane biblioteki

| Pakiet | Wersja | Licencja |
| --- | --- | --- |
| [libreyolo](https://pypi.org/project/libreyolo/1.6.0/) | 1.6.0 | MIT, kod YOLOX Apache-2.0 |
| [cloudpickle](https://pypi.org/project/cloudpickle/3.1.2/) | 3.1.2 | BSD-3-Clause |
| [mss](https://pypi.org/project/mss/10.2.0/) | 10.2.0 | MIT |
| [pycocotools](https://pypi.org/project/pycocotools/2.0.11/) | 2.0.11 | FreeBSD / BSD-2-Clause |
| [safetensors](https://github.com/huggingface/safetensors/blob/v0.8.0/LICENSE) | 0.8.0 | Apache-2.0 |

Pozostałe wymagania bazowe LibreYOLO były już w projekcie: NumPy, Pillow,
PyTorch, torchvision, PyYAML, requests, OpenCV, tqdm, typer, click, SciPy.
Ich licencje to BSD, MIT, Apache-2.0, HPND/Pillow oraz MIT/MPL-2.0 dla tqdm;
nie dodano przez tę integrację zależności GPL/AGPL ani ograniczeń non-commercial.
Nie instalujemy extras LibreYOLO ani wag pozostałych rodzin z jego katalogu.
`ultralytics==8.4.42` pozostaje bez aktualizacji.

## EigenCAM, API i urządzenia

YOLOX zwraca 80 klas COCO oraz bounding boxes w układzie oryginalnego zdjęcia,
adaptowane do dotychczasowego `/api/detect`. Brak rozpoznania zachowuje
`Nieznany artefakt`. Ścieżki Gemini, Ollama/Gemma i ranking pozostają wspólne.

EigenCAM dla YOLOX używa jego własnego tensora `C3_n4` w PAFPN, z takim samym
preprocessingiem jak detekcja. Mapa jest przycinana do obszaru obrazu bez paddingu
i skalowana z powrotem. To wizualizacja aktywacji, nie dowód przyczynowy decyzji.
W projekcie używany jest EigenCAM z pakietu `grad-cam`; nie dodajemy algorytmu GradCAM.

Adapter wybiera CUDA, jeśli zainstalowany PyTorch i runtime ją udostępniają.
Obecny Dockerfile instaluje PyTorch CPU, więc standardowy Compose działa na CPU.
Nie oznacza to potwierdzenia działania GPU ani wydajności na RTX 3080.

## Opcje pominięte

- YOLO26: wycofany z zakresu; brak implementacji, opcji w selektorze i nowych wag w repo.
- RF-DETR Nano: kod i wagi core Nano mają
  [Apache-2.0 według wydawcy](https://github.com/roboflow/rf-detr#license).
  Nie dodano biblioteki ani modelu: aktualny mechanizm CAM opiera się na
  przestrzennych aktywacjach CNN. RF-DETR używa DINOv2, projekcji wieloskalowej
  i wyników transformerowego dekodera; potrzebuje osobno zweryfikowanego adaptera
  warstw, preprocessing/postprocessing i wyrównania mapy do obrazu. Nie podstawiamy
  mapy innego detektora jako wyjaśnienia RF-DETR.
- Nie użyto RF-DETR Atto/Femto/Pico/XL/2XL ani rozszerzenia `rfdetr_plus`.
