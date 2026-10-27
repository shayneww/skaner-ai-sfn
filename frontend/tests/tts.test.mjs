import assert from "node:assert/strict";
import test from "node:test";
import { SpeechQueue } from "../src/utils/tts.ts";

const flush = () => new Promise((resolve) => queueMicrotask(resolve));
function fixture(play = () => Promise.resolve()) {
  const audios = [];
  const queue = new SpeechQueue((url) => {
    const audio = { url, onended: null, onerror: null, paused: false,
      play, pause() { this.paused = true; }, removeAttribute() {}, load() {} };
    audios.push(audio);
    return audio;
  });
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
