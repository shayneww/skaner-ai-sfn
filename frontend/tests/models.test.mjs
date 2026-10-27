import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { yoloModels } from "../src/constants/models.ts";

test("selector keeps existing identifiers and maps cosmic labels to audited weights", () => {
  assert.deepEqual(yoloModels, [
    { id: "yolov8", displayName: "Księżycowy Zwiadowca", weights: "yolov8n.pt" },
    { id: "yolo11", displayName: "Gwiezdny Odkrywca", weights: "yolo11n.pt" },
    { id: "yolox_tiny", displayName: "☄️ Kosmiczny Łowca", weights: "LibreYOLOXt.pt" },
  ]);
  assert.equal(new Set(yoloModels.map((model) => model.id)).size, yoloModels.length);
  const scanner = readFileSync(new URL("../src/pages/Scanner.tsx", import.meta.url), "utf8");
  assert.match(scanner, /value=\{model.id\}>\{model.displayName\}/);
  assert.match(scanner, /const modelName = selectedModelRef.current/);
  assert.match(scanner, /model_name=\$\{modelName\}/);
  assert.match(scanner, /onChange=\{handleModelChange\}/);
});
