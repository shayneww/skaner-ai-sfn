// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
export type ScanStage =
  | "idle"
  | "waiting"
  | "object_detected"
  | "prediction"
  | "scanning"
  | "yolo_result"
  | "heatmap_quiz"
  | "gradcam_result"
  | "activation_grid"
  | "gemini_result"
  | "card_result"
  | "error";

export type Detection = {
  model?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  confidence: number;
};

export type ArtifactCard = {
  name?: string;
  rarity?: string;
  power?: string;
  xp?: number;
  description?: string;
  bonus_xp?: number;
  error?: string;
};

export type ScanResult = {
  model?: string;
  detections?: Detection[];
  artifact?: ArtifactCard | null;
  explanation_image?: string | null;
};

export type LeaderboardAddResponse = {
  entry_id?: number | string | null;
  position?: unknown;
  rank?: unknown;
  place?: unknown;
  entry?: {
    id?: number | string | null;
    position?: unknown;
    rank?: unknown;
    place?: unknown;
  } | null;
};

export type ScreenMode = "start" | "prepare" | "scanning" | "analysis" | "card" | "error";
