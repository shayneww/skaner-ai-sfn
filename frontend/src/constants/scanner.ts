import type { ScanStage, ScreenMode } from "../types/scanner";

export const stageMessages: Record<ScanStage, string> = {
  idle: "Budzę się..",
  waiting: "Hej, połóż tu coś!",
  object_detected: "Wykryto obiekt! 🎯",
  scanning: "Skanowanie znaleziska! 🖼️",
  yolo_result: "Szukam kształtów! 🔎",
  gradcam_result: "Gdzie patrzy Sztuczna Inteligencja? 🗺️",
  activation_grid: "Aktywacja mózgu AI! 🧠",
  gemini_result: "Tworzę twoją opowieść... 🪄",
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
    "Teraz AI pokazuje swoje „myślenie” – najpierw ramki, potem mapa ciepła, neurony i na końcu magiczna opowieść!",
  card:
    "Gotowe! Opowiadacz wymyślił opowieść o twoim skarbie. Nazwij siebie i wejdź do rankingu!",
  error: "WYSTĄPIŁ BŁĄD! Poproś pomocnika stanowiska o pomoc.",
};

export const stageSubtitle: Partial<Record<ScanStage, string>> = {
  object_detected: "Algorytm skanera wykrył ruch na stoisku! Ciekawe, co tym razem znaleźliście..",
};

export const ttsLines: Partial<Record<ScanStage, string>> = {
  waiting: "Połóż przedmiot.",
  object_detected: "Wykryto obiekt.",
  scanning: "Skanowanie.",
  yolo_result: "Rozpoznano przedmioty.",
  gradcam_result: "Analiza mapy ciepła.",
  activation_grid: "Neurony.",
  gemini_result: "Tworzenie opowieści.",
  card_result: "Karta gotowa.",
};

export const missionSteps = [
  { label: "Skanowanie znaleziska", hint: "Utworzenie mapy cech", emoji: "🔎" },
  { label: "Aktywacja neuronów", hint: "Przetworzenie informacji przez AI", emoji: "🧠" },
  { label: "Kształty", hint: "Detektor", emoji: "🎯" },
  { label: "Heatmapa", hint: "Punkty ciepła", emoji: "🔥" },
  { label: "Opowieść", hint: "AI Twórca", emoji: "✨" },
] as const;

export const stageTransitions: Partial<
  Record<ScanStage, { emoji: string; label: string; kidLine: string }>
> = {
  scanning: { emoji: "🔎", label: "Skanowanie Znaleziska", kidLine: "Skaner rozpoczyna analizę!" },
  yolo_result: { emoji: "🎯", label: "Detekcja Kształtów", kidLine: "Znalazłam kształty!" },
  gradcam_result: { emoji: "🔥", label: "Mapa ciepła", kidLine: "Tu AI patrzyło najmocniej!" },
  activation_grid: { emoji: "🧠", label: "Aktywacja neuronów", kidLine: "Skaner zaczyna przetwarzać informacje!" },
  gemini_result: { emoji: "✨", label: "AI pisze historię", kidLine: "Tworzę opowieść…" },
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
    emoji: "🎯",
    title: "Detektor Kształtów",
    body: "Zielone ramki to zbiory pikseli, które przypominają komputerowi rzeczy z jego ogromnej biblioteki pamięci.",
  },
  gradcam_result: {
    emoji: "🔥",
    title: "Gdzie patrzy AI?",
    body: "Kolorowe plamy pokazują nam, które miejsca na zdjęciu były dla sztucznej inteligencji najważniejsze przy decyzji.",
  },
  gemini_result: {
    emoji: "✨",
    title: "AI Opowiadacz",
    body: "Inteligentny pomocnik zbiera wszystkie informacje o skarbie i na ich podstawie pisze dla Ciebie kreatywną historię!",
  },
  card_result: {
    emoji: "🏆",
    title: "Misja zaliczona!",
    body: "Twój skarb dołącza do wielkiej kolekcji odkrywców! Każde skanowanie to prawdziwa nauka o świecie maszyn.",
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
  cardReveal: 45000,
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
