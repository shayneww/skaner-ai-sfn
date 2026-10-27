import assert from "node:assert/strict";
import test from "node:test";
import { SpeechQueue } from "../src/utils/tts.ts";

const flush = () => new Promise((resolve) => queueMicrotask(resolve));
function fixture(play = () => Promise.resolve(), pauseMs = 0) {
  const audios = [];
  const queue = new SpeechQueue((url) => {
    const audio = { url, onended: null, onerror: null, paused: false,
      play, pause() { this.paused = true; }, removeAttribute() {}, load() {} };
    audios.push(audio);
    return audio;
  }, pauseMs);
  return { queue, audios };
}

test("same stage/id runs once, repeated renders do not cancel audio", async () => {
  const { queue, audios } = fixture();
  queue.enterStage("prediction");
  const first = queue.speak("Guess", "main");
  assert.equal(queue.speak("Guess", "main"), first);
  await flush();
  queue.enterStage("prediction");
  assert.equal(audios.length, 1);
  assert.equal(audios[0].paused, false);
  audios[0].onended();
  await first;
  await queue.speak("Guess", "main");
  assert.equal(audios.length, 1);
});

test("feedback waits for the main utterance; idle waits for both", async () => {
  const { queue, audios } = fixture();
  queue.speak("Question", "main");
  const feedback = queue.speak("Correct", "answer");
  let idle = false;
  const completion = queue.whenIdle().then(() => { idle = true; });
  await flush();
  assert.equal(audios.length, 1);
  audios[0].onended();
  assert.equal(audios.length, 2);
  assert.equal(idle, false);
  audios[1].onended();
  await Promise.all([feedback, completion]);
  assert.equal(idle, true);
});

test("forced stage change cancels obsolete queued audio and ignores late rejection", async () => {
  let reject;
  const { queue, audios } = fixture(() => new Promise((_, fail) => { reject = fail; }));
  queue.speak("Old main", "main");
  queue.speak("Old hint", "hint");
  await flush();
  const rejectOld = reject;
  queue.enterStage("card_result");
  const card = queue.speak("Card", "main");
  await flush();
  rejectOld(new Error("late AbortError"));
  await flush();
  assert.equal(audios.length, 2);
  assert.equal(audios[0].paused, true);
  assert.equal(audios[1].paused, false);
  audios[1].onended();
  await card;
});

test("reset and StrictMode cleanup cancel pending work before playback and allow a second scan", async () => {
  const { queue, audios } = fixture();
  queue.speak("Welcome", "main");
  queue.reset();
  queue.speak("Welcome", "main");
  await flush();
  assert.equal(audios.length, 1);
  queue.reset();
  assert.equal(audios[0].paused, true);
  await queue.whenIdle();
  queue.speak("Welcome", "main");
  await flush();
  assert.equal(audios.length, 2);
  audios[1].onended();
});

test("audio errors and autoplay rejection release the queue", async () => {
  const rejected = fixture(() => Promise.reject(new Error("NotAllowedError")));
  await rejected.queue.speak("Welcome", "main");
  await rejected.queue.whenIdle();
  const { queue, audios } = fixture();
  const done = queue.speak("Unavailable server", "main");
  await flush();
  audios[0].onerror();
  await done;
  await queue.whenIdle();
});

test("stalled network is bounded and cannot block the mission indefinitely", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { queue, audios } = fixture(() => new Promise(() => {}));
  const done = queue.speak("Stalled request", "main");
  await flush();
  t.mock.timers.tick(45000);
  await done;
  assert.equal(audios[0].paused, true);
  await queue.whenIdle();
});

test("a missing audio runtime releases narration without throwing into the app", async () => {
  const queue = new SpeechQueue(() => { throw new Error("Audio unavailable"); });
  await queue.speak("Narration", "main");
  await queue.whenIdle();
});

test("answer feedback replaces obsolete questions and hints, without interrupting itself on rerender", async () => {
  const { queue, audios } = fixture();
  queue.speak("Question", "main");
  queue.speak("Hint", "hint");
  await flush();
  const feedback = queue.speak("Correct", "answer", { replace: true });
  await flush();
  assert.equal(audios.length, 2);
  assert.equal(audios[0].paused, true);
  assert.equal(queue.speak("Correct", "answer", { replace: true }), feedback);
  assert.equal(audios[1].paused, false);
  audios[1].onended();
  await feedback;
});

test("narration pauses between sentences and a stage change discards waiting audio", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { queue, audios } = fixture(undefined, 650);
  queue.enterStage("prediction");
  queue.speak("Question", "main");
  const oldHint = queue.speak("Old hint", "hint");
  await flush();
  audios[0].onended();
  t.mock.timers.tick(649);
  assert.equal(audios.length, 1);
  queue.enterStage("scanning");
  const current = queue.speak("Start analysis", "main");
  await flush();
  t.mock.timers.tick(1);
  assert.equal(audios.length, 2);
  assert.match(decodeURIComponent(audios[1].url), /Start analysis/);
  audios[1].onended();
  await Promise.all([oldHint, current, queue.whenIdle()]);
});

test("reset cancels a narration pause and starts the next mission cleanly", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { queue, audios } = fixture(undefined, 650);
  queue.speak("First", "main");
  const obsolete = queue.speak("Old mission", "hint");
  await flush();
  audios[0].onended();
  queue.reset();
  const next = queue.speak("New mission", "main");
  await flush();
  assert.equal(audios.length, 2);
  t.mock.timers.tick(650);
  assert.equal(audios.length, 2);
  audios[1].onended();
  await Promise.all([obsolete, next, queue.whenIdle()]);
});

test("finished operations dismiss queued and active waiting messages without cancelling quiz feedback", async () => {
  const { queue, audios } = fixture();
  queue.speak("Quiz feedback", "answer");
  const waiting = queue.speak("Still processing", "analysis-wait");
  await flush();
  queue.dismiss("analysis-wait");
  await waiting;
  assert.equal(audios[0].paused, false);
  audios[0].onended();
  assert.equal(audios.length, 1);
  const active = queue.speak("Processing", "another-wait");
  await flush();
  queue.dismiss("another-wait");
  await active;
  assert.equal(audios[1].paused, true);
  await queue.whenIdle();
});

test("a larger transition uses its own narration pause without delaying other work", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const { queue, audios } = fixture(undefined, 650);
  queue.speak("Transition", "transition", { pauseAfterMs: 1100 });
  const instruction = queue.speak("Task", "main");
  await flush();
  audios[0].onended();
  t.mock.timers.tick(1099);
  assert.equal(audios.length, 1);
  t.mock.timers.tick(1);
  assert.equal(audios.length, 2);
  audios[1].onended();
  await instruction;
});
