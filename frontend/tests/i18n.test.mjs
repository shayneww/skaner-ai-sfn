// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { syncGlobalLanguage, translations } from "../src/utils/i18n.ts";
import {
  getCardRarityClass,
  softenArtifactWords,
  translateDetectionLabel,
  yoloLabelDictionary,
} from "../src/utils/scanner.ts";
import {
  acceptedPredictionAnswers,
  checkPredictionAnswer,
} from "../src/utils/scoring.ts";
import { SpeechQueue } from "../src/utils/tts.ts";

const scan = (label) => ({ detections: [{ label }] });

test("dual-value YOLO dictionary provides both Polish and English labels for all 80+ entries", () => {
  const entries = Object.entries(yoloLabelDictionary);
  assert.ok(entries.length >= 82, `Expected >= 82 YOLO dictionary keys, got ${entries.length}`);
  for (const [key, value] of entries) {
    assert.equal(typeof value.pl, "string", `Missing PL label for ${key}`);
    assert.equal(typeof value.en, "string", `Missing EN label for ${key}`);
    assert.ok(value.pl.trim().length > 0, `Empty PL label for ${key}`);
    assert.ok(value.en.trim().length > 0, `Empty EN label for ${key}`);
  }
  assert.equal(translateDetectionLabel("cell phone", "pl"), "telefon");
  assert.equal(translateDetectionLabel("cell phone", "en"), "phone");
  assert.equal(translateDetectionLabel("scissors", "pl"), "nożyczki");
  assert.equal(translateDetectionLabel("scissors", "en"), "scissors");
  assert.equal(translateDetectionLabel("Nieznany artefakt", "en"), "Unknown artifact");
  assert.equal(translateDetectionLabel("Unknown artifact", "pl"), "Nieznany artefakt");
});

test("dual-value prediction scoring accepts both English and Polish answers", () => {
  const englishSamples = {
    "cell phone": ["phone", "smartphone", "cell phone", "mobile phone"],
    mouse: ["mouse", "computer mouse"],
    remote: ["remote", "remote control", "tv remote"],
    bottle: ["bottle", "water bottle"],
    cup: ["cup", "mug", "teacup"],
    keyboard: ["keyboard", "computer keyboard"],
    laptop: ["laptop", "notebook", "computer"],
    book: ["book", "notebook"],
    clock: ["clock", "watch", "wristwatch"],
    scissors: ["scissors", "shears"],
  };
  for (const [label, answers] of Object.entries(englishSamples)) {
    assert.ok(Array.isArray(acceptedPredictionAnswers[label].pl));
    assert.ok(Array.isArray(acceptedPredictionAnswers[label].en));
    for (const answer of answers) {
      assert.equal(
        checkPredictionAnswer(answer, scan(label)),
        "correct",
        `Expected "${answer}" to be accepted for ${label}`,
      );
    }
  }
});

test("softenArtifactWords softens Polish words without corrupting English artifact text", () => {
  assert.equal(
    softenArtifactWords("This ancient artifact holds cosmic artifacts."),
    "This ancient artifact holds cosmic artifacts.",
  );
  assert.equal(
    softenArtifactWords("Ten artefakt jest niezwykły."),
    "Ten kosmiczne znalezisko jest niezwykły.",
  );
});

test("getCardRarityClass handles both Polish and English rarities", () => {
  assert.equal(getCardRarityClass("Common"), "rarity-common");
  assert.equal(getCardRarityClass("Pospolity"), "rarity-common");
  assert.equal(getCardRarityClass("Rare"), "rarity-rare");
  assert.equal(getCardRarityClass("Rzadki"), "rarity-rare");
  assert.equal(getCardRarityClass("Epic"), "rarity-epic");
  assert.equal(getCardRarityClass("Epicki"), "rarity-epic");
  assert.equal(getCardRarityClass("Legendary"), "rarity-legendary");
  assert.equal(getCardRarityClass("Legendarny"), "rarity-legendary");
});

test("TTS requests include lang=en when English is active and omit it for Polish", async () => {
  const urls = [];
  const queue = new SpeechQueue((url) => {
    const audio = {
      url,
      onended: null,
      onerror: null,
      paused: false,
      play: () => Promise.resolve(),
      pause() {
        this.paused = true;
      },
      removeAttribute() {},
      load() {},
    };
    urls.push(url);
    queueMicrotask(() => audio.onended?.());
    return audio;
  }, 0);

  try {
    syncGlobalLanguage("en");
    await queue.speak("Hello young explorer!", "en-test");
    assert.equal(
      urls[0],
      `/api/tts?text=${encodeURIComponent("Hello young explorer!")}&lang=en`,
    );

    syncGlobalLanguage("pl");
    await queue.speak("Witaj młody odkrywco!", "pl-test");
    assert.equal(
      urls[1],
      `/api/tts?text=${encodeURIComponent("Witaj młody odkrywco!")}`,
    );
  } finally {
    syncGlobalLanguage("pl");
  }
});

test("language switcher exists only in the initial start menu (!hasStarted) and not in Leaderboard", () => {
  const scannerSource = readFileSync(
    new URL("../src/pages/Scanner.tsx", import.meta.url),
    "utf8",
  );
  const leaderboardSource = readFileSync(
    new URL("../src/pages/Leaderboard.tsx", import.meta.url),
    "utf8",
  );

  const [beforeMissionStage, missionStagePart] = scannerSource.split(
    '<section className={`cosmic-stage mission-stage ${screenMode}-stage`}>',
  );
  assert.ok(beforeMissionStage.includes('className="lang-switcher"'));
  assert.ok(!missionStagePart.includes("lang-switcher"));
  assert.ok(!missionStagePart.includes("handleLanguageSelect"));
  assert.ok(!leaderboardSource.includes("lang-switcher"));
  assert.ok(!leaderboardSource.includes("setLang"));
});

test("English UI strings stay closely matched in character length to Polish UI strings", () => {
  const compareLeaves = (plNode, enNode, path = "") => {
    if (typeof plNode === "string" && typeof enNode === "string") {
      assert.ok(enNode.length > 0, `Empty EN translation at ${path}`);
      if (plNode.length >= 12) {
        const ratio = enNode.length / plNode.length;
        assert.ok(
          ratio >= 0.55 && ratio <= 1.45,
          `Length ratio out of bounds at ${path}: PL(${plNode.length})="${plNode}" vs EN(${enNode.length})="${enNode}"`,
        );
      }
      return;
    }
    if (Array.isArray(plNode) && Array.isArray(enNode)) {
      assert.equal(plNode.length, enNode.length, `Array length mismatch at ${path}`);
      plNode.forEach((item, idx) => compareLeaves(item, enNode[idx], `${path}[${idx}]`));
      return;
    }
    if (plNode && typeof plNode === "object" && enNode && typeof enNode === "object") {
      for (const key of Object.keys(plNode)) {
        compareLeaves(plNode[key], enNode[key], path ? `${path}.${key}` : key);
      }
    }
  };

  compareLeaves(translations.pl.ui, translations.en.ui, "ui");
  compareLeaves(translations.pl.leaderboard, translations.en.leaderboard, "leaderboard");
  compareLeaves(translations.pl.missionSteps, translations.en.missionSteps, "missionSteps");
});
