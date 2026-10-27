import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { SpeechQueue } from "../src/utils/tts.ts";
import { ttsLines, stageMessages, scanStageDurationsMs } from "../src/constants/scanner.ts";
import { yoloModels } from "../src/constants/models.ts";
import { wait, getMissionStepIndex } from "../src/utils/scanner.ts";

const source = ts.createSourceFile("Scanner.tsx", readFileSync(new URL("../src/pages/Scanner.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function extract(predicate, context) {
  let body;
  function visit(node) {
    if (predicate(node)) body = node.getText(source);
    ts.forEachChild(node, visit);
  }
  visit(source);
  assert.ok(body);
  const { outputText } = ts.transpileModule(`const fn = ${body};`, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } });
  return new Function(...Object.keys(context), `${outputText}; return fn;`)(...Object.values(context));
}
function callback(name, context) {
  return extract((node) => ts.isArrowFunction(node) && ts.isCallExpression(node.parent) && ts.isVariableDeclaration(node.parent.parent) && node.parent.parent.name.getText(source) === name, context);
}
function action(name, context) {
  return extract((node) => ts.isArrowFunction(node) && ts.isVariableDeclaration(node.parent) && node.parent.name.getText(source) === name, context);
}
function narrate(context) {
  return extract((node) => ts.isArrowFunction(node) && ts.isCallExpression(node.parent) && node.parent.expression.getText(source) === "useEffect" && node.body.getText(source).includes("speech.enterStage"), { isStageActive: true, ...context })();
}
function audioFixture() {
  const lines = [];
  const speech = new SpeechQueue((url) => {
    lines.push(new URL(url, "http://localhost").searchParams.get("text"));
    const audio = { onended: null, onerror: null, pause() {}, removeAttribute() {}, load() {},
      play() { queueMicrotask(() => audio.onended?.()); return Promise.resolve(); } };
    return audio;
  }, 0);
  return { speech, lines };
}
const noop = () => {};
const result = { detections: [{ label: "cell phone", confidence: 0.9 }], explanation_image: "data:image/jpeg;base64,test", artifact: { name: "Skarb", xp: 120 } };

test("Start mission requests Supertonic synchronously in the click and rerenders do not replay it", async () => {
  const { speech, lines } = audioFixture();
  const stages = [];
  const start = action("startMission", {
    speech, speak: speech.speak.bind(speech), ttsLines, stageMessages,
    resetEducationState: () => speech.reset(), setProcessStage: (stage) => stages.push(stage),
    setHasStarted: noop, setStageDetail: noop,
  });
  start();
  assert.match(lines[0], /Witaj.*Misja rozpoczęta/);
  assert.deepEqual(stages, ["waiting"]);
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, result: null, predictionResult: null, capturedImage: null };
  for (const stage of ["waiting", "object_detected", "waiting"]) narrate({ ...context, processStage: stage });
  await speech.whenIdle();
  assert.equal(lines.length, 1);
});

test("ready camera speaks preparation and photo instructions without waiting for narration", async () => {
  const { speech, lines } = audioFixture();
  speech.enterStage("camera");
  const stream = { getTracks: () => [] };
  const startCamera = action("startCamera", {
    cancelled: false, streamRef: { current: null },
    navigator: { mediaDevices: { getUserMedia: async () => stream } }, attachStream: async () => {},
    isScanningRef: { current: false }, capturedImageRef: { current: null },
    setProcessStage: noop, setStageDetail: noop, stageMessages, ttsLines,
    speak: speech.speak.bind(speech),
  });
  await startCamera();
  await speech.whenIdle();
  assert.match(lines[0], /Umieść przedmiot w polu kamery/);
  assert.match(lines[0], /Kiedy będziesz gotowy, zrób zdjęcie/);
});

test("camera movement keeps the starting audio alive while synthesis is still pending", async () => {
  const audios = [];
  const speech = new SpeechQueue(() => {
    const audio = { onended: null, onerror: null, paused: false,
      play: () => new Promise(() => {}), pause() { this.paused = true; }, removeAttribute() {}, load() {} };
    audios.push(audio);
    return audio;
  }, 0);
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, capturedImage: null, result: null, predictionResult: null };
  narrate({ ...context, processStage: "waiting" });
  const start = speech.speak("Witaj, młody odkrywco! Misja rozpoczęta.", "mission-start");
  await Promise.resolve();
  narrate({ ...context, processStage: "object_detected" });
  const cancelled = audios[0].paused;
  speech.reset();
  await start;
  assert.equal(cancelled, false);
});

test("a captured photo is audible even when movement already used the stage main ID", async () => {
  const { speech, lines } = audioFixture();
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, result: null, predictionResult: null };
  narrate({ ...context, capturedImage: null, processStage: "object_detected" });
  await speech.whenIdle();
  narrate({ ...context, capturedImage: "photo", processStage: "object_detected" });
  await speech.whenIdle();
  assert.match(lines.at(-1), /Zdjęcie gotowe/);
});

test("automatic photo and immediate prediction share one valid question without cancelling or repeating it", async () => {
  const { speech, lines } = audioFixture();
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, result: null, predictionResult: null, capturedImage: "photo" };
  narrate({ ...context, processStage: "object_detected" });
  narrate({ ...context, processStage: "prediction" });
  narrate({ ...context, processStage: "prediction" });
  await speech.whenIdle();
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Zdjęcie gotowe.*Jak myślisz/);
});

test("prediction feedback stays valid when the analysis animation becomes interactive", async () => {
  const audios = [];
  const speech = new SpeechQueue((url) => {
    const audio = { url, paused: false, onended: null, onerror: null,
      play: () => new Promise(() => {}), pause() { this.paused = true; }, removeAttribute() {}, load() {} };
    audios.push(audio);
    return audio;
  }, 0);
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, result: null, predictionResult: null, capturedImage: "photo", processStage: "scanning" };
  narrate({ ...context, isStageActive: false });
  await Promise.resolve();
  narrate({ ...context, isStageActive: true });
  const cancelled = audios[0].paused;
  const text = decodeURIComponent(audios[0].url);
  speech.reset();
  assert.equal(cancelled, false);
  assert.match(text, /Ciekawy typ.*Rozpoczynam analizę/);
  assert.equal(audios.length, 1);
});

test("map to neurons has one transition message followed by the existing stations instruction", async () => {
  const { speech, lines } = audioFixture();
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, result, predictionResult: null, capturedImage: "photo", processStage: "activation_grid" };
  narrate({ ...context, isStageActive: false });
  narrate({ ...context, isStageActive: false });
  await speech.whenIdle();
  assert.match(lines[0], /Znalazłeś ważne cechy obrazu.*informacja wędruje dalej/);
  narrate({ ...context, isStageActive: true });
  narrate({ ...context, isStageActive: true });
  await speech.whenIdle();
  assert.equal(lines.length, 2);
  assert.match(lines[1], /kolejne warstwy/);
});

test("optional feature handoff awards zero XP, is idempotent and does not await audio", () => {
  let passed = false, utterances = 0;
  const artifact = { xp: 120 }, bonusXp = { current: 25 };
  const passFeatures = callback("passFeatures", {
    passedRef: { current: false }, setPassed: (value) => { passed = value; },
    speak: () => { utterances++; return new Promise(() => {}); },
    artifact, bonusXpRef: bonusXp, addEducationBonus: () => assert.fail("Handoff cannot award XP"),
  });
  assert.equal(passFeatures(), undefined);
  passFeatures();
  assert.equal(passed, true);
  assert.equal(utterances, 1);
  assert.equal(artifact.xp, 120);
  assert.equal(bonusXp.current, 25);
});

test("real narration effect runs once per stage, translates labels and never reveals result early", async () => {
  const { speech, lines } = audioFixture();
  const context = { speech, speak: speech.speak.bind(speech), ttsLines, capturedImage: null, result, predictionResult: "correct", translateDetectionLabel: () => "telefon" };
  for (const stage of ["idle", "waiting", "object_detected", "prediction", "scanning", "activation_grid", "yolo_result", "heatmap_quiz", "gradcam_result", "gemini_result", "card_result"]) {
    const before = lines.length;
    narrate({ ...context, processStage: stage });
    narrate({ ...context, processStage: stage });
    await speech.whenIdle();
    const hasNarration = !["idle", "waiting", "object_detected"].includes(stage);
    assert.equal(lines.length, before + Number(hasNarration), stage);
    if (hasNarration) assert.equal(lines.at(-1).includes("telefon"), stage === "yolo_result");
  }
  assert.equal(lines.some((line) => line.includes("cell phone")), false);
});

test("actual scan orchestration preserves stage order through ranking, reset and a second scan", async () => {
  const { speech, lines } = audioFixture();
  const stages = [], requests = [], rankings = [];
  const generation = { current: 1 }, scanning = { current: false };
  let currentResult = null;
  const setStage = (processStage) => {
    stages.push(processStage);
    const context = { speech, speak: speech.speak.bind(speech), ttsLines, capturedImage: null, result: currentResult, predictionResult: "correct", translateDetectionLabel: () => "telefon", processStage };
    narrate(context);
    narrate(context);
  };
  const run = callback("handleScan", {
    capturedImage: "image", isScanningRef: scanning, flowGenerationRef: generation, scanAbortRef: { current: null },
    speech: { whenIdle: () => assert.fail("Narration must not gate the scan"), dismiss: noop },
    setIsStageActive: noop, setProcessStage: setStage, setStageDetail: noop, bumpStageTransition: noop,
    wait: async () => {}, scanStageDurationsMs,
    waitForScienceChallenge: async () => {},
    waitForPredictionAnswer: async () => { setStage("prediction"); return "telefon"; },
    waitForHeatmapQuizAnswer: async () => { setStage("heatmap_quiz"); },
    selectedModelRef: { current: "yolox_tiny" },
    fetch: async (url) => {
      if (url === "image") return { blob: async () => new Blob(["image"]) };
      requests.push(url);
      return { ok: true, json: async () => result };
    },
    setResult: (value) => { currentResult = value; }, scorePredictionAnswer: noop,
    confetti: noop, setTimeout: noop, stageMessages: { card_result: "card" },
    authorRef: { current: "Odkrywca" },
    submitLeaderboardEntry: async (artifact) => { rankings.push(artifact.xp); },
  });
  const expected = ["prediction", "scanning", "yolo_result", "heatmap_quiz", "gradcam_result", "activation_grid", "gemini_result", "card_result"];
  for (let scan = 0; scan < 2; scan++) {
    setStage("waiting");
    await speech.whenIdle();
    setStage("object_detected");
    await speech.whenIdle();
    await run();
    assert.equal(scanning.current, false);
    generation.current++;
    speech.reset();
    currentResult = null;
  }
  assert.deepEqual(stages, [...["waiting", "object_detected", ...expected], ...["waiting", "object_detected", ...expected]]);
  assert.deepEqual(requests, ["/api/detect?model_name=yolox_tiny", "/api/detect?model_name=yolox_tiny"]);
  assert.deepEqual(rankings, [120, 120]);
  assert.equal(lines.length, 16);
});

test("reset during an awaited transition prevents stale stage and ranking updates", async () => {
  const { speech } = audioFixture();
  const generation = { current: 1 }, stages = [];
  let resume;
  const waiting = new Promise((resolve) => { resume = resolve; });
  const run = callback("handleScan", {
    capturedImage: "image", isScanningRef: { current: false }, flowGenerationRef: generation, speech,
    scanAbortRef: { current: null }, selectedModelRef: { current: "yolov8" },
    waitForPredictionAnswer: () => waiting,
    setProcessStage: (stage) => stages.push(stage),
  });
  const pending = run();
  await new Promise((resolve) => queueMicrotask(resolve));
  generation.current++;
  speech.reset();
  resume("telefon");
  await pending;
  assert.deepEqual(stages, []);
});

test("quiz duplicate clicks award once and audio never delays its feedback timer", async () => {
  let finishAudio, timer;
  const audio = new Promise((resolve) => { finishAudio = resolve; });
  const generation = { current: 1 };
  let bonuses = 0, transitions = 0, utterances = 0;
  const answer = callback("handleHeatmapQuizAnswer", {
    heatmapQuizScoredRef: { current: false }, flowGenerationRef: generation,
    setHeatmapQuizSubmitted: noop, setSelectedHeatmapAnswer: noop, setHeatmapQuizResult: noop,
    addEducationBonus: () => bonuses++, setHeatmapQuizFeedback: noop, clearHeatmapQuizTimeout: noop,
    speak: () => { utterances++; return audio; },
    heatmapQuizTimeoutRef: { current: null }, heatmapQuizResolverRef: { current: () => transitions++ },
    HEATMAP_QUIZ_FEEDBACK_MS: 1600, setTimeout: (fn) => { timer = fn; },
  });
  answer("important-areas");
  answer("important-areas");
  timer();
  assert.equal(bonuses, 1);
  assert.equal(utterances, 1);
  assert.equal(transitions, 1);
  generation.current++;
  finishAudio();
  await audio;
  assert.equal(transitions, 1);
});

function controlledScan(overrides = {}) {
  const stages = [], details = [], requests = [], rankings = [], timers = [];
  const context = {
    capturedImage: "image", isScanningRef: { current: false }, flowGenerationRef: { current: 1 },
    scanAbortRef: { current: null }, selectedModelRef: { current: "yolov8" },
    speech: { whenIdle: () => assert.fail("Audio cannot block scan orchestration"), dismiss: noop }, speak: noop,
    setProcessStage: (stage) => stages.push(stage), setStageDetail: (detail) => details.push(detail),
    setIsStageActive: noop, bumpStageTransition: noop, wait: async () => {}, scanStageDurationsMs,
    waitForPredictionAnswer: async () => "telefon", waitForScienceChallenge: async () => {},
    waitForHeatmapQuizAnswer: async () => {}, scorePredictionAnswer: noop, setResult: noop,
    fetch: async (url, options) => {
      if (url === "image") return { blob: async () => new Blob(["image"]) };
      requests.push({ url, options });
      return { ok: true, json: async () => result };
    },
    confetti: noop, stageMessages: { card_result: "card" }, authorRef: { current: "Odkrywca" },
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return 0; },
    submitLeaderboardEntry: async () => rankings.push("saved"),
    ...overrides,
  };
  return { context, stages, details, requests, rankings, timers, run: callback("handleScan", context) };
}
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };

test("feature handoff follows the completed backend response and never gates the next stage on its audio", async () => {
  let receivedBackendResponse = false, interactions = 0;
  const passFeatures = callback("passFeatures", {
    passedRef: { current: false }, setPassed: noop,
    speak: () => { interactions++; return new Promise(() => {}); },
  });
  const harness = controlledScan();
  const fetchResult = harness.context.fetch;
  harness.context.fetch = async (url, options) => {
    const response = await fetchResult(url, options);
    if (url.startsWith("/api/detect")) receivedBackendResponse = true;
    return response;
  };
  harness.context.setProcessStage = (stage) => {
    harness.stages.push(stage);
    if (stage === "activation_grid") {
      assert.equal(receivedBackendResponse, true);
      passFeatures();
    }
  };
  await callback("handleScan", harness.context)();
  assert.equal(interactions, 1);
  assert.equal(harness.stages.at(-1), "card_result");
  assert.equal(harness.requests.length, 1);
  assert.deepEqual(harness.rankings, ["saved"]);
  assert.equal(result.artifact.xp, 120);
});

test("prediction and lesson completion do not wait for audio", () => {
  let answer, completed;
  const prediction = callback("handlePredictionSubmit", {
    predictionInput: "telefon", predictionSubmittedRef: { current: false },
    setPredictionSubmitted: noop, setPredictionInput: noop, setPredictionAnswer: noop,
    predictionResolverRef: { current: (value) => { answer = value; } },
    speak: () => new Promise(() => {}), speech: { whenIdle: () => new Promise(() => {}) },
  });
  prediction();
  assert.equal(answer, "telefon");
  const complete = callback("completeScienceChallenge", {
    challengeResolverRef: { current: (value) => { completed = value; } },
    speech: { whenIdle: () => new Promise(() => {}) },
  });
  complete(true);
  assert.equal(completed, true);
});

test("a slow detect request stays scanning, keeps its status separate and suppresses duplicate scans", async () => {
  let finish;
  const pending = new Promise((resolve) => { finish = resolve; });
  const utterances = [], dismissed = [];
  const harness = controlledScan({
    speak: (...args) => utterances.push(args),
    speech: { dismiss: (id) => dismissed.push(id), whenIdle: () => assert.fail("Narration cannot gate analysis") },
  });
  harness.context.fetch = async (url, options) => {
    if (url === "image") return { blob: async () => new Blob(["image"]) };
    harness.requests.push({ url, options });
    return pending;
  };
  const run = callback("handleScan", harness.context);
  const mission = run();
  await flush();
  assert.deepEqual(harness.stages, ["scanning"]);
  assert.equal(harness.requests.length, 1);
  assert.deepEqual(utterances, []);
  harness.timers.find((timer) => timer.ms === 12000).fn();
  assert.match(harness.details.at(-1), /Analiza nadal trwa/);
  assert.equal(utterances.length, 1);
  assert.equal(utterances[0][1], "analysis-wait");
  await run();
  assert.equal(harness.requests.length, 1);
  finish({ ok: true, json: async () => result });
  await mission;
  assert.equal(harness.stages.at(-1), "card_result");
  assert.deepEqual(dismissed, ["analysis-wait"]);
});

for (const model of yoloModels) {
  test(`select ${model.id} and send its technical id immediately, before React renders`, async () => {
    const harness = controlledScan();
    let displayed;
    const select = callback("handleModelChange", {
      yoloModels, selectedModelRef: harness.context.selectedModelRef,
      setSelectedModel: (value) => { displayed = value; },
    });
    select({ target: { value: model.id } });
    assert.equal(displayed, model.id);
    await harness.run();
    assert.equal(harness.requests[0].url, `/api/detect?model_name=${model.id}`);
    assert.equal(harness.requests[0].options.body.get("user_guess"), "telefon");
  });
}

test("the selected model is frozen for the mission across prediction input", async () => {
  let answer;
  const harness = controlledScan({ waitForPredictionAnswer: () => new Promise((resolve) => { answer = resolve; }) });
  const mission = harness.run();
  harness.context.selectedModelRef.current = "yolox_tiny";
  answer("telefon");
  await mission;
  assert.equal(harness.requests[0].url, "/api/detect?model_name=yolov8");
});

test("reset aborts an in-flight detection and suppresses stale results and ranking", async () => {
  const harness = controlledScan();
  harness.context.fetch = async (url, options) => {
    if (url === "image") return { blob: async () => new Blob(["image"]) };
    return new Promise((_, reject) => options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true }));
  };
  const mission = callback("handleScan", harness.context)();
  await flush();
  harness.context.flowGenerationRef.current++;
  harness.context.scanAbortRef.current.abort();
  await mission;
  assert.deepEqual(harness.stages, ["scanning"]);
  assert.deepEqual(harness.rankings, []);
});

test("HTTP errors identify the detect request without declaring the backend offline", async () => {
  const harness = controlledScan({ fetch: async (url) => url === "image"
    ? { blob: async () => new Blob(["image"]) }
    : { ok: false, status: 503 } });
  await harness.run();
  assert.equal(harness.stages.at(-1), "error");
  assert.match(harness.details.at(-1), /HTTP 503/);
  assert.doesNotMatch(harness.details.at(-1), /Brak połączenia|Sprawdź połączenie/);
});

test("the visual step indicator follows result, heatmap and then neurons", () => {
  assert.deepEqual(["scanning", "yolo_result", "heatmap_quiz", "gradcam_result", "activation_grid", "gemini_result", "card_result"]
    .map((stage) => getMissionStepIndex(stage === "scanning" ? "scanning" : stage === "card_result" ? "card" : "analysis", stage)),
  [0, 1, 2, 2, 3, 4, 4]);
});

test("reset cancels visual timers immediately", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  const transition = wait(120000, controller.signal);
  controller.abort();
  await assert.rejects(transition, { name: "AbortError" });
  t.mock.timers.tick(120000);
});

test("heatmap timeout from a reset scan cannot resolve the next quiz", () => {
  let timer, advanced = false;
  const generation = { current: 1 };
  const answer = callback("handleHeatmapQuizAnswer", {
    heatmapQuizScoredRef: { current: false }, flowGenerationRef: generation,
    setHeatmapQuizSubmitted: noop, setSelectedHeatmapAnswer: noop, setHeatmapQuizResult: noop,
    addEducationBonus: noop, setHeatmapQuizFeedback: noop, clearHeatmapQuizTimeout: noop,
    speak: () => new Promise(() => {}), heatmapQuizTimeoutRef: { current: null },
    heatmapQuizResolverRef: { current: () => { advanced = true; } },
    HEATMAP_QUIZ_FEEDBACK_MS: 1600, setTimeout: (fn) => { timer = fn; },
  });
  answer("important-areas");
  generation.current++;
  timer();
  assert.equal(advanced, false);
});

test("capture waits for a camera frame and cannot replace an active scan", () => {
  const video = { readyState: 0, videoWidth: 0, videoHeight: 0 };
  let captures = 0;
  const scanning = { current: false }, captured = { current: null }, stages = [];
  const capture = callback("capturePhoto", {
    videoRef: { current: video }, canvasRef: { current: {
      getContext: () => ({ drawImage: () => captures++ }), toDataURL: () => "image",
    } },
    isScanningRef: scanning, capturedImageRef: captured, isPausedRef: { current: false },
    setCapturedImage: noop, setResult: noop, setStageDetail: noop,
    setProcessStage: (stage) => stages.push(stage),
  });
  assert.equal(capture(), null);
  Object.assign(video, { readyState: 4, videoWidth: 640, videoHeight: 480 });
  assert.equal(capture(true), "image");
  assert.equal(captured.current, "image");
  scanning.current = true;
  assert.equal(capture(), null);
  assert.equal(captures, 1);
  assert.deepEqual(stages, ["object_detected"]);
});
