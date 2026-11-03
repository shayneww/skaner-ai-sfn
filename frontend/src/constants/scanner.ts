import type { ScanStage, ScreenMode } from "../types/scanner";

export const stageMessages: Record<ScanStage, string> = {
  idle: "Budzę się..",
  waiting: "Połóż przedmiot na skanerze! 🧭",
  object_detected: "Wykryto obiekt! 🎯",
  prediction: "🤖 Zgadnij, co zobaczy AI!",
  scanning: "Skanowanie znaleziska! 🖼️",
  yolo_result: "Rozpoznano obiekt! 🔎",
  heatmap_quiz: "Co pokaże kolorowa mapa cieplna AI?",
  gradcam_result: "Wyjaśnienie decyzji 🌐",
  activation_grid: "Aktywacja neuronów! 🧠",
  gemini_result: "Tworzenie karty odkrywcy!",
  card_result: "Wow! Nowe znalezisko! 🏆",
  error: "Ups! Coś poszło nie tak ⚠️",
};

export const stageCopy: Record<ScreenMode, string> = {
  start:
    "Witaj na Śląskim Festiwalu Nauki! 👋 Zobacz krok po kroku, jak sztuczna inteligencja analizuje obraz: od pojedynczych pikseli po zaawansowane wnioskowanie.",
  prepare:
    "Połóż cokolwiek fajnego na skanerze na stoisku. Skaner sam zrobi zdjęcie, gdy wykryje jakiś przedmiot!",
  scanning:
    "Patrz! Skaner zaczyna tworzyć mapę cech! 🗺️",
  analysis:
    "Sztuczna sieć neuronowa rozpoczyna przetwarzanie danych!",
  card:
    "Gotowe! Generatywny model AI przygotował unikalną Kartę Odkrywcy. Wpisz swój pseudonim i dołącz do rankingu!",
  error: "Wystąpił błąd analizy. Poproś o pomoc opiekuna stanowiska naukowego.",
};

export const stageSubtitle: Partial<Record<ScanStage, string>> = {
  object_detected: "Algorytm skanera wykrył ruch na stoisku! Ciekawe, co tym razem znaleźliście..",
  prediction: "Jak myślisz, co jest na skanerze?",
  activation_grid: "Sztuczny mózg inteligencji zaczyna działać!",
  yolo_result: "Model detekcji YOLO zlokalizował obiekt i oszacował stopień pewności!",
  heatmap_quiz: "Jak sądzisz: na które fragmenty zdjęcia sztuczna inteligencja zwróciła największą uwagę?",
  gradcam_result: "Spójrzmy dlaczego Sztuczna Inteligencja podjęła taką decyzję!",
  gemini_result: "Ostatni krok! Potężny model językowy analizuje dane i własnymi słowami pisze opowieść o Twoim skarbie.",
};

export const ttsLines: Partial<Record<ScanStage, string>> = {
  idle: "Witaj, młody odkrywco! Przygotuj się na naukową misję ze sztuczną inteligencją.",
  waiting: "Umieść przedmiot w polu kamery. Kiedy będziesz gotowy, zrób zdjęcie lub poczekaj bez ruchu.",
  object_detected: "Przytrzymaj przedmiot nieruchomo. Za chwilę zrobię zdjęcie.",
  prediction: "Zdjęcie gotowe! Jak myślisz, co zobaczy model? Wybierz lub wpisz swój typ.",
  scanning: "Ciekawy typ. Sprawdźmy teraz odpowiedź sztucznej inteligencji. Rozpoczynam analizę zdjęcia.",
  yolo_result: "Mam wynik detekcji! Sprawdźmy wspólnie, jak model zinterpretował ten kształt i czy mógł się pomylić.",
  heatmap_quiz: "A teraz zagadka. Co pokażą kolory na mapie aktywacji sieci?",
  gradcam_result: "Czas sprawdzić mapę aktywacji. Kolory wyróżniają silniejsze aktywacje sieci. Przesuń suwak do obu końców i porównaj obrazy.",
  activation_grid: "Informacja przechodzi przez kolejne warstwy sieci neuronowej. Obserwuj przepływ sygnału od pikseli do rozpoznania.",
  gemini_result: "Czas na podsumowanie. Zobaczmy, jak model językowy opisze Twoje znalezisko w Karcie Odkrywcy.",
  card_result: "Karta Odkrywcy jest gotowa! Obejrzyj podsumowanie i wpisz pseudonim odkrywcy do rankingu.",
  error: "Ups, analiza się nie powiodła. Spróbujmy wykonać skanowanie jeszcze raz.",
};

export const missionSteps = [
  { label: "Skanowanie znaleziska", hint: "Ekstrakcja cech (CNN)", emoji: "🔎" },
  { label: "Rozpoznanie obiektu", hint: "Detekcja i klasyfikacja (YOLO)", emoji: "🎯" },
  { label: "Mapa ciepła", hint: "Wyjaśnienie decyzji (Grad-CAM)", emoji: "🔥" },
  { label: "Aktywacja neuronów", hint: "Przetwarzanie w sieci neuronowej", emoji: "🧠" },
  { label: "Karta odkrywcy", hint: "Generatywna synteza (LLM)", emoji: "✨" },
] as const;

export const stageTransitions: Partial<
  Record<ScanStage, { emoji: string; label: string; kidLine: string }>
> = {
  prediction: { emoji: "🤖", label: "Hipoteza badawcza", kidLine: "Najpierw stawiasz hipotezę, potem sprawdzamy model AI!" },
  scanning: { emoji: "🔎", label: "Skanowanie Znaleziska", kidLine: "Filtry splotowe rozpoczynają analizę!" },
  yolo_result: { emoji: "🎯", label: "Rozpoznanie obiektu", kidLine: "Model YOLO zlokalizował Twój obiekt!" },
  heatmap_quiz: { emoji: "🔥", label: "Pytanie o mapę uwagi", kidLine: "Zgadnij, które cechy zwróciły uwagę modelu!" },
  gradcam_result: { emoji: "🔥", label: "Mapa Grad-CAM", kidLine: "Wyjaśnienie decyzji modelu w praktyce!" },
  activation_grid: { emoji: "🧠", label: "Aktywacja neuronów", kidLine: "Impuls przepływa przez warstwy sieci!" },
  gemini_result: { emoji: "✨", label: "Karta odkrywcy", kidLine: "Model językowy syntezuje opis!" },
  card_result: { emoji: "🏆", label: "Karta gotowa!", kidLine: "Świetna praca naukowa!" },
};

export const scienceFacts: Partial<Record<ScanStage, { emoji: string; title: string; body: string }>> = {
  waiting: {
    emoji: "👁️",
    title: "Oczy AI (Wizja komputerowa)",
    body: "Kamera rejestruje klatki wideo na bieżąco. Algorytm detekcji ruchu porównuje kolejne obrazy i wykrywa pojawienie się nowego obiektu.",
  },
  object_detected: {
    emoji: "📸",
    title: "Obiekt w kadrze! 📸",
    body: "Skaner widzi Twój przedmiot! Przytrzymaj go nieruchomo przez chwilę, aby aparat zrobił ostre zdjęcie do analizy.",
  },
  prediction: {
    emoji: "🤖",
    title: "Twoja hipoteza badawcza",
    body: "Stawiasz hipotezę naukową przed poznaniem wyniku. Sztuczna inteligencja analizuje piksele niezależnie od Twojego wyboru!",
  },
  scanning: {
    emoji: "🔎",
    title: "Mapa cech",
    body: "Małe okienko przesuwa się po każdym pikselu obrazka, pokolei zapisując napotkane informacje oraz zamieniając je na liczby.",
  },
  activation_grid: {
    emoji: "🧠",
    title: "Sztuczny mózg",
    body: "Neurony AI to mali cyfrowi pomocnicy, którzy wspólnie uczą komputer rozumieć to, co właśnie widzi na obrazku.",
  },
  yolo_result: {
    emoji: "🟩",
    title: "Rozpoznanie kształtów",
    body: "Sztuczna Inteligencja błyskawicznie przeszukuje miliony wzorców, by dopasować kształt do znanych jej przedmiotów!",
  },
  heatmap_quiz: {
    emoji: "🔥",
    title: "Wyjaśnialna AI (Explainable AI)",
    body: "Metoda Grad-CAM oblicza gradienty wag sieci i nakłada mapę uwagi na oryginalne zdjęcie badawcze.",
  },
  gradcam_result: {
    emoji: "🔥",
    title: "Mapa ciepła (uwaga AI) 🔥",
    body: "Cieplejsze kolory pokazują miejsca, na które sztuczna inteligencja zwróciła największą uwagę podczas podejmowania decyzji!",
  },
  gemini_result: {
    emoji: "✨",
    title: "Generatywne modele językowe",
    body: "Duży model językowy (LLM) łączy wyniki rozpoznania z bazą wiedzy, tworząc spójny opis obiektu i przypisując mu atrybuty naukowe.",
  },
  card_result: {
    emoji: "🏆",
    title: "Eksperyment zaliczony!",
    body: "Twój obiekt dołącza do bazy danych odkrywców! Każde skanowanie to praktyczna lekcja metodologii sztucznej inteligencji.",
  },
};

export const analysisSubSteps = [
  { key: "activation_grid", label: "Neurony", icon: "🧠" },
  { key: "yolo_result", label: "Kształty", icon: "🎯" },
  { key: "gradcam_result", label: "Heatmapa", icon: "🔥" },
  { key: "gemini_result", label: "Opowieść", icon: "✨" },
] as const;

export const scanStageDurationsMs = {
  scanning: 12000,
  activationGrid: 20000,
  yoloResult: 20000,
  gradcamResult: 20000,
  gradcamSkip: 1500,
  geminiResult: 20000,
  cardReveal: 60000,
} as const;

export const celebrationConfetti = [
  { icon: "✦", top: "10%", left: "12%", color: "var(--moon)", size: "2rem", speed: "7s" },
  { icon: "★", top: "18%", left: "78%", color: "var(--star)", size: "2.2rem", speed: "8s" },
  { icon: "✶", top: "32%", left: "8%", color: "var(--pink)", size: "1.8rem", speed: "6s" },
  { icon: "🚀", top: "20%", left: "48%", color: "var(--star)", size: "2.4rem", speed: "9s" },
  { icon: "✦", top: "62%", left: "14%", color: "var(--green)", size: "2rem", speed: "7.5s" },
  { icon: "★", top: "70%", left: "82%", color: "var(--moon)", size: "1.9rem", speed: "6.8s" },
  { icon: "✶", top: "82%", left: "42%", color: "var(--pink)", size: "2.1rem", speed: "8.2s" },
] as const;

export const activationValues = Array.from({ length: 80 }, (_, index) => {
  const wave = Math.sin(index * 1.73) * 0.32 + Math.cos(index * 0.41) * 0.21 + 0.48;
  return Math.max(0.05, Math.min(0.98, Number(wave.toFixed(2))));
});
