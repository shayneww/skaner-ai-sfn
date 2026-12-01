// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { ArtifactCard, ScanResult } from "../types/scanner.ts";
import { yoloLabelDictionary } from "./scanner.ts";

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

const UNKNOWN_DETECTION_LABELS = new Set([
  "unknown",
  "nieznany",
  "nieznany artefakt",
  "unknown artifact",
  "identified object",
  "zidentyfikowany przedmiot",
]);

/**
 * Check the child's answer against the primary detection label (accepting both PL and EN):
 * - First matches rich synonym lists in acceptedPredictionAnswers (10 popular quiz classes),
 * - Then matches all 80 COCO classes from yoloLabelDictionary (PL + EN),
 * - For Vision Fallback detections (model === "ollama_vision"), matches normalized label or word overlap.
 */
export function checkPredictionAnswer(answer: string, scanResult: ScanResult): PredictionCheckResult {
  const detection = scanResult.detections?.[0];
  const label = detection?.label;
  if (!label) return "unknown";

  const normalizedLabel = normalizeQuizText(label);
  if (!normalizedLabel || UNKNOWN_DETECTION_LABELS.has(normalizedLabel)) return "unknown";

  const normalizedAnswer = normalizeQuizText(answer);

  // 1. Rich synonym list for core quiz classes
  const entry = acceptedPredictionAnswers[normalizedLabel];
  if (entry) {
    if (!normalizedAnswer) return "incorrect";
    const allAccepted = [...entry.pl, ...entry.en];
    return allAccepted.some((accepted) => normalizeQuizText(accepted) === normalizedAnswer)
      ? "correct"
      : "incorrect";
  }

  // 2. Full 80-class COCO dual-language dictionary
  const cocoEntry = yoloLabelDictionary[label.toLowerCase()] ?? yoloLabelDictionary[normalizedLabel];
  if (cocoEntry) {
    if (!normalizedAnswer) return "incorrect";
    const accepted = [normalizedLabel, normalizeQuizText(cocoEntry.pl), normalizeQuizText(cocoEntry.en)];
    return accepted.includes(normalizedAnswer) ? "correct" : "incorrect";
  }

  // 3. Vision Fallback detection (free-form PL or EN label identified by vision model)
  if (detection?.model === "ollama_vision") {
    if (!normalizedAnswer) return "incorrect";
    if (normalizedAnswer === normalizedLabel) return "correct";
    if (normalizedAnswer.length >= 3 && (normalizedLabel.includes(normalizedAnswer) || normalizedAnswer.includes(normalizedLabel))) {
      return "correct";
    }
    return "incorrect";
  }

  return "unknown";
}

export const MAX_MISSION_BONUS_XP = 75;

/** Award prediction hypothesis bonus (+25 XP), capped at MAX_MISSION_BONUS_XP. */
export const addInteractionBonus = (bonusXp: number, amount = 25) =>
  Math.min(MAX_MISSION_BONUS_XP, bonusXp + amount);

/** Award solved science challenge bonus (+10 XP each), capped at MAX_MISSION_BONUS_XP. */
export const addChallengeBonus = (bonusXp: number) =>
  Math.min(MAX_MISSION_BONUS_XP, bonusXp + 10);

/** Preserve backend card XP; use zero consistently when no card XP is available. */
export const getArtifactXp = (artifact?: ArtifactCard | null) => artifact?.xp ?? 0;

/** LLM bonus_xp is deliberately excluded from the ranking score. */
export const getTotalXp = (artifact: ArtifactCard | null | undefined, bonusXp: number) =>
  getArtifactXp(artifact) + bonusXp;
