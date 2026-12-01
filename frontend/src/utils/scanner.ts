// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { ScanStage, ScreenMode, LeaderboardAddResponse } from "../types/scanner";

/** Wait for a visual transition; reset/unmount cancels the old mission immediately. */
export const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  if (signal?.aborted) { reject(signal.reason); return; }
  const onAbort = () => {
    clearTimeout(timer);
    reject(signal?.reason);
  };
  const timer = setTimeout(() => {
    signal?.removeEventListener("abort", onAbort);
    resolve();
  }, ms);
  signal?.addEventListener("abort", onAbort, { once: true });
});

export const normalizeLeaderboardPosition = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.trunc(value);
  }
  if (typeof value === "string") {
    const parsedValue = Number.parseInt(value, 10);
    if (Number.isFinite(parsedValue) && parsedValue > 0) {
      return parsedValue;
    }
  }
  return null;
};

export const getLeaderboardPosition = (payload: LeaderboardAddResponse) => {
  const candidates = [
    payload.position,
    payload.rank,
    payload.place,
    payload.entry?.position,
    payload.entry?.rank,
    payload.entry?.place,
  ];

  for (const candidate of candidates) {
    const position = normalizeLeaderboardPosition(candidate);
    if (position) return position;
  }
  return null;
};

export const softenArtifactWords = (value?: string | number | null) =>
  String(value ?? "")
    .replace(/\bartefaktami\b/gi, "kosmicznymi znaleziskami")
    .replace(/\bartefaktach\b/gi, "kosmicznych znaleziskach")
    .replace(/\bartefaktów\b/gi, "kosmicznych znalezisk")
    .replace(/\bartefaktu\b/gi, "kosmicznego znaleziska")
    .replace(/\bartefaktem\b/gi, "kosmicznym znaleziskiem")
    .replace(/\bartefakty\b/gi, "kosmiczne znaleziska")
    .replace(/\bartefakt\b/gi, "kosmiczne znalezisko");

/** Dual-value YOLO dictionary (PL + EN) for all 80 COCO classes + fallback labels. */
export const yoloLabelDictionary: Record<string, { pl: string; en: string }> = {
  person: { pl: "człowiek", en: "person" },
  bicycle: { pl: "rower", en: "bicycle" },
  car: { pl: "auto", en: "car" },
  motorcycle: { pl: "motocykl", en: "motorbike" },
  airplane: { pl: "samolot", en: "airplane" },
  bus: { pl: "autobus", en: "bus" },
  train: { pl: "pociąg", en: "train" },
  truck: { pl: "ciężarówka", en: "truck" },
  boat: { pl: "łódź", en: "boat" },
  "traffic light": { pl: "sygnalizacja", en: "traffic light" },
  "fire hydrant": { pl: "hydrant", en: "fire hydrant" },
  "stop sign": { pl: "znak stop", en: "stop sign" },
  "parking meter": { pl: "parkometr", en: "parking meter" },
  bench: { pl: "ławka", en: "bench" },
  bird: { pl: "ptak", en: "bird" },
  cat: { pl: "kot", en: "cat" },
  dog: { pl: "pies", en: "dog" },
  horse: { pl: "koń", en: "horse" },
  sheep: { pl: "owca", en: "sheep" },
  cow: { pl: "krowa", en: "cow" },
  elephant: { pl: "słoń", en: "elephant" },
  bear: { pl: "niedźwiedź", en: "bear" },
  zebra: { pl: "zebra", en: "zebra" },
  giraffe: { pl: "żyrafa", en: "giraffe" },
  backpack: { pl: "plecak", en: "backpack" },
  umbrella: { pl: "parasol", en: "umbrella" },
  handbag: { pl: "torebka", en: "handbag" },
  tie: { pl: "krawat", en: "necktie" },
  suitcase: { pl: "walizka", en: "suitcase" },
  frisbee: { pl: "frisbee", en: "frisbee" },
  skis: { pl: "narty", en: "skis" },
  snowboard: { pl: "snowboard", en: "snowboard" },
  "sports ball": { pl: "piłka", en: "ball" },
  kite: { pl: "latawiec", en: "kite" },
  "baseball bat": { pl: "kij bejsbolowy", en: "baseball bat" },
  "baseball glove": { pl: "rękawica bejsbolowa", en: "baseball glove" },
  skateboard: { pl: "deskorolka", en: "skateboard" },
  surfboard: { pl: "deska surfingowa", en: "surfboard" },
  "tennis racket": { pl: "rakieta do tenisa", en: "tennis racket" },
  bottle: { pl: "butelka", en: "bottle" },
  "wine glass": { pl: "kieliszek", en: "wine glass" },
  cup: { pl: "kubek", en: "cup" },
  fork: { pl: "widelec", en: "fork" },
  knife: { pl: "nóż", en: "knife" },
  spoon: { pl: "łyżka", en: "spoon" },
  bowl: { pl: "miska", en: "bowl" },
  banana: { pl: "banan", en: "banana" },
  apple: { pl: "jabłko", en: "apple" },
  sandwich: { pl: "kanapka", en: "sandwich" },
  orange: { pl: "pomarańcza", en: "orange" },
  broccoli: { pl: "brokuł", en: "broccoli" },
  carrot: { pl: "marchewka", en: "carrot" },
  hot_dog: { pl: "hot dog", en: "hot dog" },
  "hot dog": { pl: "hot dog", en: "hot dog" },
  pizza: { pl: "pizza", en: "pizza" },
  donut: { pl: "pączek", en: "donut" },
  cake: { pl: "ciasto", en: "cake" },
  chair: { pl: "krzesło", en: "chair" },
  couch: { pl: "kanapa", en: "couch" },
  "potted plant": { pl: "roślina", en: "plant" },
  bed: { pl: "łóżko", en: "bed" },
  "dining table": { pl: "stół", en: "table" },
  toilet: { pl: "toaleta", en: "toilet" },
  tv: { pl: "ekran", en: "screen" },
  laptop: { pl: "laptop", en: "laptop" },
  mouse: { pl: "myszka", en: "mouse" },
  remote: { pl: "pilot", en: "remote" },
  keyboard: { pl: "klawiatura", en: "keyboard" },
  "cell phone": { pl: "telefon", en: "phone" },
  microwave: { pl: "mikrofala", en: "microwave" },
  oven: { pl: "piekarnik", en: "oven" },
  toaster: { pl: "toster", en: "toaster" },
  sink: { pl: "zlew", en: "sink" },
  refrigerator: { pl: "lodówka", en: "fridge" },
  book: { pl: "książka", en: "book" },
  clock: { pl: "zegar", en: "clock" },
  vase: { pl: "wazon", en: "vase" },
  scissors: { pl: "nożyczki", en: "scissors" },
  "teddy bear": { pl: "pluszowy miś", en: "teddy bear" },
  "hair drier": { pl: "suszarka", en: "hair dryer" },
  toothbrush: { pl: "szczoteczka", en: "toothbrush" },
  "nieznany artefakt": { pl: "Nieznany artefakt", en: "Unknown artifact" },
  "unknown artifact": { pl: "Nieznany artefakt", en: "Unknown artifact" },
};

export const translateDetectionLabel = (label: string, lang?: "pl" | "en") => {
  const activeLang =
    lang ??
    ((globalThis as { __i18n?: { lang?: "pl" | "en" } }).__i18n?.lang === "en"
      ? "en"
      : "pl");
  const entry = yoloLabelDictionary[label.toLowerCase()];
  return entry ? entry[activeLang] : label;
};

export const getScreenMode = (hasStarted: boolean, processStage: ScanStage): ScreenMode => {
  if (!hasStarted) return "start";
  if (processStage === "scanning") return "scanning";
  if (
    processStage === "prediction" ||
    processStage === "yolo_result" ||
    processStage === "heatmap_quiz" ||
    processStage === "gradcam_result" ||
    processStage === "activation_grid" ||
    processStage === "gemini_result"
  ) {
    return "analysis";
  }
  if (processStage === "card_result") return "card";
  if (processStage === "error") return "error";
  return "prepare";
};

export const getMissionStepIndex = (screenMode: ScreenMode, processStage?: ScanStage) => {
  if (screenMode === "start" || screenMode === "prepare") return -1;
  if (screenMode === "scanning") return 0;
  if (screenMode === "analysis") {
    if (processStage === "prediction") return 0;
    if (processStage === "yolo_result") return 1;
    if (processStage === "heatmap_quiz") return 2;
    if (processStage === "gradcam_result") return 2;
    if (processStage === "activation_grid") return 3;
    if (processStage === "gemini_result") return 4;
    return 1;
  }
  if (screenMode === "card") return 4;
  return -1;
};

export const getActivationCellClass = (value: number) => {
  if (value >= 0.82) return "activation-cell is-hot";
  if (value >= 0.62) return "activation-cell is-warm";
  if (value >= 0.38) return "activation-cell is-cool";
  return "activation-cell is-cold";
};
export const getCardRarityClass = (rarityStr?: string) => {
  if (!rarityStr) return "rarity-common";
  const r = rarityStr.toLowerCase();
  if (r.includes("legend") || r.includes("mitycz") || r.includes("mythic")) return "rarity-legendary";
  if (r.includes("epi") || r.includes("bardzo rzadk")) return "rarity-epic";
  if (r.includes("rzadk") || r.includes("rare")) return "rarity-rare";
  return "rarity-common";
};
