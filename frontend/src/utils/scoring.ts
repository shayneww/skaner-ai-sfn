// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { ArtifactCard, ScanResult } from "../types/scanner";

export type PredictionCheckResult = "correct" | "incorrect" | "unknown";

/** Dual-language (PL + EN) YOLO vocabulary for scoring user hypotheses. */
export const acceptedPredictionAnswers: Record<string, { pl: string[]; en: string[] }> = {
  "cell phone": {
    pl: ["telefon", "smartfon", "komórka", "komorka", "telefon komórkowy", "telefon komorkowy"],
    en: ["phone", "cell phone", "cellphone", "smartphone", "mobile", "mobile phone"],
  },
  mouse: {
    pl: ["mysz", "myszka", "myszka komputerowa"],
    en: ["mouse", "computer mouse", "pc mouse"],
  },
  remote: {
    pl: ["pilot", "pilot do telewizora", "pilot tv"],
    en: ["remote", "remote control", "tv remote", "controller"],
  },
  bottle: {
    pl: ["butelka"],
    en: ["bottle", "water bottle"],
  },
  cup: {
    pl: ["kubek", "filiżanka", "filizanka"],
    en: ["cup", "mug", "teacup", "coffee cup"],
  },
  keyboard: {
    pl: ["klawiatura"],
    en: ["keyboard", "computer keyboard"],
  },
  laptop: {
    pl: ["laptop", "komputer", "komputer przenośny", "komputer przenosny"],
    en: ["laptop", "computer", "notebook", "laptop computer", "pc"],
  },
  book: {
    pl: ["książka", "ksiazka"],
    en: ["book", "notebook", "textbook", "storybook"],
  },
  clock: {
    pl: ["zegar", "zegarek"],
    en: ["clock", "watch", "wristwatch", "alarm clock"],
  },
  scissors: {
    pl: ["nożyczki", "nozyczki"],
    en: ["scissors", "shears"],
  },
};

const normalizeQuizText = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[_-]+/g, " ")
  .trim()
  .replace(/\s+/g, " ");

/** Check the child's answer against the primary YOLO label (accepting both PL and EN), independently of the LLM. */
export function checkPredictionAnswer(answer: string, scanResult: ScanResult): PredictionCheckResult {
  const label = scanResult.detections?.[0]?.label;
  if (!label) return "unknown";
  const entry = acceptedPredictionAnswers[normalizeQuizText(label)];
  if (!entry) return "unknown";
  const normalizedAnswer = normalizeQuizText(answer);
  if (!normalizedAnswer) return "incorrect";
  const allAccepted = [...entry.pl, ...entry.en];
  return allAccepted.some((accepted) => normalizeQuizText(accepted) === normalizedAnswer)
    ? "correct"
    : "incorrect";
}

/** Award one main interaction; the two interactions can contribute at most 50 XP. */
export const addInteractionBonus = (bonusXp: number) => Math.min(50, bonusXp + 25);

/** Preserve backend card XP; use zero consistently when no card XP is available. */
export const getArtifactXp = (artifact?: ArtifactCard | null) => artifact?.xp ?? 0;

/** LLM bonus_xp is deliberately excluded from the ranking score. */
export const getTotalXp = (artifact: ArtifactCard | null | undefined, bonusXp: number) =>
  getArtifactXp(artifact) + bonusXp;
