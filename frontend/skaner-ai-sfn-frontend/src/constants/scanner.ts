import type { ScanStage, ScreenMode } from "../types/scanner";

export const stageMessages: Record<ScanStage, string> = {
  idle: "Budzę skaner...",
  waiting: "Połóż swój skarb tutaj! 🔽",
  object_detected: "Skaner gotowy do akcji! 📸",
  scanning: "Skanuję mapę cech! 🔎",
  yolo_result: "Szukam kształtów! 🎯",
  gradcam_result: "Gdzie patrzy Sztuczna Inteligencja? 🔥",
  activation_grid: "Neurony się budzą! 🧠",
  gemini_result: "Tworzę twoją opowieść... ✨",
  card_result: "Wow! Nowe znalezisko! 🏆",
  error: "Ups! Coś poszło nie tak 🤕",
};

export const stageCopy: Record<ScreenMode, string> = {
  start:
    "Hej, odkrywco! 🔭 Zobaczysz tu krok po kroku, jak komputer rozpoznaje przedmioty – jak prawdziwy naukowiec!",
  prepare:
    "Połóż cokolwiek fajnego w świecącym okienku. Skaner sam zrobi zdjęcie, gdy obrazek będzie spokojny – nie musisz klikać!",
  scanning:
    "Patrz! Małe okienko jeździ po zdjęciu i buduje mapę cech. Tak działa mózg robota-kamerzysty!",
  analysis:
    "Teraz AI pokazuje swoje „myślenie” – najpierw ramki, potem mapa ciepła, neurony i na końcu magiczna opowieść!",
  card:
    "Gotowe! AI Opowiadacz wymyślił opowieść o twoim skarbie. Spójrz na drugi ekran – jesteś w rankingu!",
  error: "Poproś pomocnika o stanowisku – zaraz wrócimy do skanowania!",
};

export const missionSteps = [
  { label: "Skan", hint: "Mapa cech", emoji: "🔎" },
  { label: "Neurony", hint: "Aktywacja", emoji: "🧠" },
  { label: "Kształty", hint: "Detektor", emoji: "🎯" },
  { label: "Heatmapa", hint: "Punkty ciepła", emoji: "🔥" },
  { label: "Opowieść", hint: "AI Twórca", emoji: "✨" },
] as const;

export const stageTransitions: Partial<
  Record<ScanStage, { emoji: string; label: string; kidLine: string }>
> = {
  scanning: { emoji: "🔎", label: "Skanowanie Obrazu", kidLine: "Okienko skanuje piksele!" },
  yolo_result: { emoji: "🎯", label: "Detekcja Kształtów", kidLine: "Znalazłam kształty!" },
  gradcam_result: { emoji: "🔥", label: "Mapa ciepła", kidLine: "Tu AI patrzyło najmocniej!" },
  activation_grid: { emoji: "🧠", label: "Aktywacja neuronów", kidLine: "Mózg maszyny świeci!" },
  gemini_result: { emoji: "✨", label: "AI pisze historię", kidLine: "Tworzę opowieść…" },
  card_result: { emoji: "🏆", label: "Karta gotowa!", kidLine: "Super robota!" },
};

export const scienceFacts: Partial<Record<ScanStage, { emoji: string; title: string; body: string }>> = {
  waiting: {
    emoji: "👁️",
    title: "Oczy robota",
    body: "Kamera bez przerwy analizuje klatki. Widzi obrazek jako tysiące kolorowych kropek – tak komputer „widzi” świat!",
  },
  object_detected: {
    emoji: "📸",
    title: "Obraz zablokowany",
    body: "Przedmiot na stanowisku widoczny znakomicie – skaner złapał ostrość i jest gotowy do wielkiej analizy!",
  },
  scanning: {
    emoji: "🔎",
    title: "Skanowanie detali",
    body: "Małe okienko przesuwa się po zdjęciu jak lupa. Poniżej rośnie mapa cech – cyfrowe wzorce, które zauważył robot.",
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
  /** Animacja kernela + fetch API równolegle (~13×13 kroków × 60 ms ≈ 10 s) */
  scanning: 12000,
  /** Siatka aktywacji neuronów - przeniesiona na początek by pokazać wybudzanie mózgu */
  activationGrid: 20000,
  /** Zielone ramki YOLO — dzieci muszą je zobaczyć */
  yoloResult: 20000,
  /** Pełnoekranowa heatmapa Grad-CAM */
  gradcamResult: 20000,
  /** Krótki skip gdy backend nie zwrócił heatmapy */
  gradcamSkip: 1500,
  /** Gemini „myśli” — krótsze, bo głównie tekst z boku */
  geminiResult: 20000,
  /** Karta widoczna przed modalem gratulacji */
  cardReveal: 20000,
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
