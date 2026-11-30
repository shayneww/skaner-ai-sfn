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
    .replace(/\bartefakt\b/gi, "kosmiczne znalezisko")
    .replace(/\bartifacts\b/gi, "kosmiczne znaleziska")
    .replace(/\bartifact\b/gi, "kosmiczne znalezisko");

export const translateDetectionLabel = (label: string) => {
  const dict: Record<string, string> = {
    person: "człowiek",
    bicycle: "rower",
    car: "auto",
    motorcycle: "motocykl",
    airplane: "samolot",
    bus: "autobus",
    train: "pociąg",
    truck: "ciężarówka",
    boat: "łódź",
    "traffic light": "sygnalizacja",
    "fire hydrant": "hydrant",
    "stop sign": "znak stop",
    "parking meter": "parkometr",
    bench: "ławka",
    bird: "ptak",
    cat: "kot",
    dog: "pies",
    horse: "koń",
    sheep: "owca",
    cow: "krowa",
    elephant: "słoń",
    bear: "niedźwiedź",
    zebra: "zebra",
    giraffe: "żyrafa",
    backpack: "plecak",
    umbrella: "parasol",
    handbag: "torebka",
    tie: "krawat",
    suitcase: "walizka",
    frisbee: "frisbee",
    skis: "narty",
    snowboard: "snowboard",
    "sports ball": "piłka",
    kite: "latawiec",
    "baseball bat": "kij bejsbolowy",
    "baseball glove": "rękawica bejsbolowa",
    skateboard: "deskorolka",
    surfboard: "deska surfingowa",
    "tennis racket": "rakieta do tenisa",
    bottle: "butelka",
    "wine glass": "kieliszek",
    cup: "kubek",
    fork: "widelec",
    knife: "nóż",
    spoon: "łyżka",
    bowl: "miska",
    banana: "banan",
    apple: "jabłko",
    sandwich: "kanapka",
    orange: "pomarańcza",
    broccoli: "brokuł",
    carrot: "marchewka",
    hot_dog: "hot dog",
    pizza: "pizza",
    donut: "pączek",
    cake: "ciasto",
    chair: "krzesło",
    couch: "kanapa",
    "potted plant": "roślina",
    bed: "łóżko",
    "dining table": "stół",
    toilet: "toaleta",
    tv: "ekran",
    laptop: "laptop",
    mouse: "myszka",
    remote: "pilot",
    keyboard: "klawiatura",
    "cell phone": "telefon",
    microwave: "mikrofala",
    oven: "piekarnik",
    toaster: "toster",
    sink: "zlew",
    refrigerator: "lodówka",
    book: "książka",
    clock: "zegar",
    vase: "wazon",
    scissors: "nożyczki",
    "teddy bear": "pluszowy miś",
    "hair drier": "suszarka",
    toothbrush: "szczoteczka",
  };
  return dict[label.toLowerCase()] || label;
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
  if (r.includes("legend") || r.includes("mitycz")) return "rarity-legendary";
  if (r.includes("epi") || r.includes("bardzo rzadk")) return "rarity-epic";
  if (r.includes("rzadk")) return "rarity-rare";
  return "rarity-common";
};
