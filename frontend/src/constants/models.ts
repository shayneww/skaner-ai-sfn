// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
/** Only id is sent to /api/detect; weights documents the backend mapping. */
export const yoloModels = [
  { id: "yolov8", displayName: "Księżycowy Zwiadowca", weights: "yolov8n.pt" },
  { id: "yolo11", displayName: "Gwiezdny Odkrywca", weights: "yolo11n.pt" },
  { id: "yolox_tiny", displayName: "☄️ Kosmiczny Łowca", weights: "LibreYOLOXt.pt" },
] as const;
