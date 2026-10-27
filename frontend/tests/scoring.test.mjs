import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import { addInteractionBonus, checkPredictionAnswer, getArtifactXp, getTotalXp } from "../src/utils/scoring.ts";

// Exercise the real Scanner callbacks without requiring a browser or an AI model.
const scanner = ts.createSourceFile("Scanner.tsx", readFileSync(new URL("../src/pages/Scanner.tsx", import.meta.url), "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
function callback(name, context) {
  let body;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(scanner) === name) {
      body = node.initializer.arguments[0].getText(scanner);
    }
    ts.forEachChild(node, visit);
  }
  visit(scanner);
  assert.ok(body, `Scanner callback ${name} exists`);
  const { outputText } = ts.transpileModule(`const callback = ${body};`, { compilerOptions: { target: ts.ScriptTarget.ES2023, module: ts.ModuleKind.ESNext } });
  return new Function(...Object.keys(context), `${outputText}\nreturn callback;`)(...Object.values(context));
}

const scan = (label, bonus_xp) => ({ detections: [{ label }], artifact: { xp: 120, bonus_xp } });

for (const [label, answers] of Object.entries({
  "cell phone": ["telefon", "smartfon", "komórka", "komorka", "telefon komórkowy", "telefon komorkowy"],
  mouse: ["mysz", "myszka", "myszka komputerowa"],
  remote: ["pilot", "pilot tv", "pilot do telewizora"],
  bottle: ["butelka"], cup: ["kubek", "filiżanka", "filizanka"], keyboard: ["klawiatura"],
  laptop: ["laptop", "komputer", "komputer przenośny", "komputer przenosny"],
  book: ["książka", "ksiazka"], clock: ["zegar", "zegarek"], scissors: ["nożyczki", "nozyczki"],
})) {
  test(`preserve accepted Polish answers for ${label}`, () => {
    for (const answer of answers) assert.equal(checkPredictionAnswer(answer, scan(label)), "correct");
  });
}

test("normalize answers and reject incorrect, empty and unknown answers", () => {
  assert.equal(checkPredictionAnswer("  TELEFON   KOMÓRKOWY ", scan("cell phone")), "correct");
  assert.equal(checkPredictionAnswer("pilot", scan("mouse")), "incorrect");
  assert.equal(checkPredictionAnswer("", scan("mouse")), "incorrect");
  assert.equal(checkPredictionAnswer("butelka", scan("unknown")), "unknown");
  assert.equal(checkPredictionAnswer("butelka", {}), "unknown");
});

for (const [predictionCorrect, heatmapCorrect, expectedBonus] of [
  [false, false, 0], [true, false, 25], [false, true, 25], [true, true, 50],
]) {
  for (const llmBonus of [undefined, 0, 50, 100, 1000]) {
    test(`prediction=${predictionCorrect}, heatmap=${heatmapCorrect}, LLM bonus=${llmBonus}: ${120 + expectedBonus} XP`, async () => {
      const bonusXpRef = { current: 0 };
      const noop = () => {};
      const addEducationBonus = callback("addEducationBonus", { bonusXpRef, setBonusXp: noop, addInteractionBonus });
      const scorePrediction = callback("scorePredictionAnswer", {
        predictionScoredRef: { current: false }, checkPredictionAnswer, addEducationBonus,
        setPredictionResult: noop, setPredictionFeedback: noop,
      });
      const scoreHeatmap = callback("handleHeatmapQuizAnswer", {
        flowGenerationRef: { current: 1 }, speak: () => Promise.resolve(),
        heatmapQuizScoredRef: { current: false }, setHeatmapQuizSubmitted: noop,
        setSelectedHeatmapAnswer: noop, setHeatmapQuizResult: noop, addEducationBonus,
        setHeatmapQuizFeedback: noop, clearHeatmapQuizTimeout: noop,
        heatmapQuizTimeoutRef: { current: null }, heatmapQuizResolverRef: { current: null },
        HEATMAP_QUIZ_FEEDBACK_MS: 0, setTimeout: noop,
      });
      const result = scan("bottle", llmBonus);
      scorePrediction(predictionCorrect ? "butelka" : "mysz", result);
      scorePrediction("butelka", result); // Repeated submission must not award again.
      scoreHeatmap(heatmapCorrect ? "important-areas" : "object-weight");
      scoreHeatmap("important-areas");
      assert.equal(bonusXpRef.current, expectedBonus);

      const resolver = { current: null };
      const lesson = callback("waitForScienceChallenge", {
        setActiveChallenge: noop, challengeResolverRef: resolver,
        addEducationBonus: () => assert.fail("Lessons must not award XP"),
      });
      for (const stage of ["scanning", "activation_grid", "yolo_result", "gradcam_result", "gemini_result"]) {
        const completion = lesson(stage);
        resolver.current(true);
        await completion;
        assert.equal(bonusXpRef.current, expectedBonus);
      }

      const requests = [];
      const submit = callback("submitLeaderboardEntry", {
        flowGenerationRef: { current: 1 },
        leaderboardSubmittedRef: { current: false }, leaderboardRequestInFlightRef: { current: false },
        bonusXpRef, getTotalXp, fetch: async (url, options) => {
          requests.push({ url, body: JSON.parse(options.body) });
          return { ok: true, json: async () => ({ position: 1 }) };
        }, getLeaderboardPosition: () => 1, setLeaderboardPosition: noop,
      });
      await submit(result.artifact, "image", "Odkrywca");
      await submit(result.artifact, "image", "Odkrywca");
      assert.equal(requests.length, 1);
      assert.equal(requests[0].url, "/api/leaderboard/add");
      assert.equal(requests[0].body.xp, 120 + expectedBonus);
      assert.equal(getTotalXp(result.artifact, bonusXpRef.current), requests[0].body.xp);
      assert.equal(getArtifactXp(result.artifact), 120);
    });
  }
}

test("interaction bonus is capped at 50 XP", () => {
  let bonus = 0;
  const values = [];
  for (let i = 0; i < 10; i++) { values.push(bonus); bonus = addInteractionBonus(bonus); }
  assert.deepEqual([...new Set(values)], [0, 25, 50]);
});

test("card and total share zero fallback and preserve valid backend XP", () => {
  for (const card of [undefined, null, {}]) {
    assert.equal(getArtifactXp(card), 0);
    assert.equal(getTotalXp(card, 25), 25);
  }
  for (const xp of [0, 120, 500]) {
    assert.equal(getArtifactXp({ xp }), xp);
    assert.equal(getTotalXp({ xp, bonus_xp: 1000 }, 50), xp + 50);
  }
});
