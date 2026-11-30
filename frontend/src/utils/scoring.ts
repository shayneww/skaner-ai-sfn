// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { ArtifactCard, ScanResult } from "../types/scanner";

export type PredictionCheckResult = "correct" | "incorrect" | "unknown";

const acceptedPredictionAnswers: Record<string, string[]> = {
  "cell phone": ["telefon", "smartfon", "komórka", "komorka", "telefon komórkowy", "telefon komorkowy"],
  mouse: ["mysz", "myszka", "myszka komputerowa"],
  remote: ["pilot", "pilot do telewizora", "pilot tv"],
  bottle: ["butelka"],
  cup: ["kubek", "filiżanka", "filizanka"],
  keyboard: ["klawiatura"],
  laptop: ["laptop", "komputer", "komputer przenośny", "komputer przenosny"],
  book: ["książka", "ksiazka"],
  clock: ["zegar", "zegarek"],
  scissors: ["nożyczki", "nozyczki"],
};

const normalizeQuizText = (value: string) => value
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[_-]+/g, " ")
  .trim()
  .replace(/\s+/g, " ");

/** Check the child's answer against the primary YOLO label, independently of the LLM. */
export function checkPredictionAnswer(answer: string, scanResult: ScanResult): PredictionCheckResult {
  const label = scanResult.detections?.[0]?.label;
  if (!label) return "unknown";
  const acceptedAnswers = acceptedPredictionAnswers[normalizeQuizText(label)];
  if (!acceptedAnswers) return "unknown";
  return acceptedAnswers.some((accepted) => normalizeQuizText(accepted) === normalizeQuizText(answer))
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
