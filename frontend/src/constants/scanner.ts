import type { ScanStage, ScreenMode } from "../types/scanner";

export const stageMessages: Record<ScanStage, string> = {
  idle: "Budzę się..",
  waiting: "Hej, połóż tu coś!",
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
    "Hej, odkrywco! 👋 Zobaczysz tu krok po kroku, jak sztuczna inteligencja widzi nasz świat, skanując dosłownie każdy przedmiot!",
  prepare:
    "Połóż cokolwiek fajnego na skanerze na stoisku. Skaner sam zrobi zdjęcie, gdy wykryje jakiś przedmiot!",
  scanning:
    "Patrz! Skaner zaczyna tworzyć mapę cech! 🗺️",
  analysis:
    "Sztuczny mózg rozpoczyna analizę!",
  card:
    "Gotowe! Opowiadacz wymyślił opowieść o twoim skarbie. Nazwij siebie i wejdź do rankingu!",
  error: "WYSTĄPIŁ BŁĄD! Poproś pomocnika stanowiska o pomoc.",
};

export const stageSubtitle: Partial<Record<ScanStage, string>> = {
  object_detected: "Algorytm skanera wykrył ruch na stoisku! Ciekawe, co tym razem znaleźliście..",
  prediction: "Jak myślisz, co jest na skanerze?",
  activation_grid: "Mózg sztucznej inteligencji zaczyna działać!",
  yolo_result: "Zobacz, Skaner AI rozpoznał twój przedmiot!",
  heatmap_quiz: "Zanim zobaczymy mapę ciepła, wybierz kosmiczną odpowiedź.",
  gradcam_result: "Spójrzmy dlaczego Sztuczna Inteligencja podjęła taką decyzję!",
  gemini_result: "Ostatni krok! Potężny model językowy analizuje dane i własnymi słowami pisze opowieść o Twoim skarbie.",
};

export const ttsLines: Partial<Record<ScanStage, string>> = {
  idle: "Witaj, młody odkrywco! Przygotuj się na kosmiczną misję ze sztuczną inteligencją.",
  waiting: "Umieść przedmiot w polu kamery. Kiedy będziesz gotowy, zrób zdjęcie lub poczekaj bez ruchu.",
  object_detected: "Przytrzymaj przedmiot nieruchomo. Za chwilę zrobię zdjęcie.",
  prediction: "Zdjęcie gotowe! Jak myślisz, co zobaczy model? Wpisz swój typ.",
  scanning: "Ciekawy typ. Sprawdźmy teraz odpowiedź sztucznej inteligencji. Rozpoczynam analizę zdjęcia.",
  yolo_result: "Mam wynik! Sprawdźmy wspólnie, czy sztuczna inteligencja może się pomylić.",
  heatmap_quiz: "A teraz zagadka. Co pokażą kolory na mapie aktywacji sieci?",
  gradcam_result: "Czas sprawdzić mapę aktywacji. Kolory wyróżniają silniejsze aktywacje sieci. Przesuń suwak do obu końców i porównaj obrazy.",
  activation_grid: "Informacja przechodzi przez kolejne warstwy. Dotknij po kolei pikseli, cech i rozpoznania.",
  gemini_result: "Czas na historię twojego artefaktu. Zanim pokażę Kartę Odkrywcy, odróżnij fakt od fantazji.",
  card_result: "Karta Odkrywcy jest gotowa! Obejrzyj znalezisko i wpisz imię odkrywcy.",
  error: "Ups, skanowanie się nie udało. Spróbujmy jeszcze raz.",
};

export const missionSteps = [
  { label: "Skanowanie znaleziska", hint: "Utworzenie mapy cech", emoji: "🔎" },
  { label: "Rozpoznanie obiektu", hint: "Klasyfikacja rozpoznanego obiektu", emoji: "🎯" },
  { label: "Mapa ciepła", hint: "Wytłumaczenie decyzji Sztucznej Inteligencji", emoji: "🔥" },
  { label: "Aktywacja neuronów", hint: "Przetworzenie informacji przez AI", emoji: "🧠" },
  { label: "Karta odkrywcy", hint: "Wpis znaleziska do bazy danych", emoji: "✨" },
] as const;

export const stageTransitions: Partial<
  Record<ScanStage, { emoji: string; label: string; kidLine: string }>
> = {
  prediction: { emoji: "🤖", label: "Kosmiczne zgadywanie", kidLine: "Najpierw zgadujesz, potem sprawdzamy AI!" },
  scanning: { emoji: "🔎", label: "Skanowanie Znaleziska", kidLine: "Skaner rozpoczyna analizę!" },
  yolo_result: { emoji: "🎯", label: "Rozpoznanie obiektu", kidLine: "Skaner rozpoznał twoje znalezisko!" },
  heatmap_quiz: { emoji: "🔥", label: "Pytanie o mapę ciepła", kidLine: "Zgadnij, co pokażą kolory!" },
  gradcam_result: { emoji: "🔥", label: "Mapa ciepła", kidLine: "Wyjaśnienie decyzji Skanera w praktyce!" },
  activation_grid: { emoji: "🧠", label: "Aktywacja neuronów", kidLine: "Skaner zaczyna przetwarzać informacje!" },
  gemini_result: { emoji: "✨", label: "Karta odkrywcy", kidLine: "Skaner podsumowuje informacje!" },
  card_result: { emoji: "🏆", label: "Karta gotowa!", kidLine: "Super robota!" },
};

export const scienceFacts: Partial<Record<ScanStage, { emoji: string; title: string; body: string }>> = {
  waiting: {
    emoji: "👁️",
    title: "Oczy AI",
    body: "Algorytmy bez przerwy analizują obraz. Jeśli wykryją nowe znalezisko, natychmiast powiadamiają o tym skaner!",
  },
  object_detected: {
    emoji: "📸",
    title: "Obiekt przechwycony",
    body: "Aby poddać znaleziony przedmiot analizie, wybierz model skanera oraz kliknij przycisk \"Uruchom Skaner AI\"",
  },
  prediction: {
    emoji: "🤖",
    title: "Twoja hipoteza",
    body: "Twoja odpowiedź zostaje tylko w zabawie. AI nadal samodzielnie analizuje zdjęcie i niczego nie podpowiadamy modelowi.",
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
    title: "Mapa uwagi",
    body: "Mapa ciepła pokazuje fragmenty obrazu, które były ważne dla decyzji AI.",
  },
  gradcam_result: {
    emoji: "🔥",
    title: "Mapa ciepła",
    body: "Kolory wyróżniają obszary aktywacji modelu. Pomagają badać jego działanie, ale nie są pewnym wyjaśnieniem decyzji ani pomiarem temperatury.",
  },
  gemini_result: {
    emoji: "✨",
    title: "Tworzenie karty",
    body: "Inteligentny moduł skanera, na podstawie wcześniejszych danych, zaczyna przewidywać nazwę oraz opis twojego artefaktu.",
  },
  card_result: {
    emoji: "🏆",
    title: "Misja zaliczona!",
    body: "Twój skarb dołącza do wielkiej kolekcji odkrywców! Każde skanowanie to prawdziwa nauka o świecie AI.",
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
  cardReveal: 120000,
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
