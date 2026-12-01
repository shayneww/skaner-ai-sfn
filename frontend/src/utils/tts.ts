// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
export type SpeechOptions = { replace?: boolean; immediate?: boolean; pauseAfterMs?: number };

/** Serializes Supertonic playback within a mission and stage. */
export class SpeechQueue {
  private pending: { key: string; text: string; pauseAfterMs: number; resolve: () => void }[] = [];
  private seen = new Map<string, Promise<void>>();
  private active: { key: string; finish: () => void } | null = null;
  private scope = "idle";
  private serial = 0;
  private idleWaiters: (() => void)[] = [];
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private nextPlaybackAt = 0;
  private pauseMs: number;

  private createAudio: (url: string) => HTMLAudioElement;

  get isSpeaking(): boolean {
    return this.active !== null;
  }

  constructor(createAudio = (url: string) => new Audio(url), pauseMs = 650) {
    this.createAudio = createAudio;
    this.pauseMs = pauseMs;
  }

  /** Narration follows the screen; stage changes never wait for playback. */
  enterStage(stage: string) {
    if (this.scope === stage) return;
    this.cancel();
    this.scope = stage;
  }

  speak(text: string, id = `interaction-${++this.serial}`, options: SpeechOptions = {}): Promise<void> {
    const key = `${this.scope}:${id}`;
    const previous = this.seen.get(key);
    if (previous) return previous;
    // An answer makes the spoken question/hint obsolete, without delaying the UI.
    if (options.replace) this.cancel();
    let resolve!: () => void;
    const done = new Promise<void>((finish) => { resolve = finish; });
    this.seen.set(key, done);
    this.pending.push({ key, text, pauseAfterMs: options.pauseAfterMs ?? this.pauseMs, resolve });
    // The first mission audio starts inside the click gesture; effects stay deferred for StrictMode.
    if (options.immediate) this.playNext();
    else queueMicrotask(() => this.playNext());
    return done;
  }

  whenIdle(): Promise<void> {
    if (!this.active && !this.pending.length) return Promise.resolve();
    return new Promise((resolve) => this.idleWaiters.push(resolve));
  }

  /** Remove a status update once its operation has finished. */
  dismiss(id: string) {
    const key = `${this.scope}:${id}`;
    this.pending = this.pending.filter((item) => {
      if (item.key !== key) return true;
      item.resolve();
      return false;
    });
    if (this.active?.key === key) this.active.finish();
    this.notifyIdle();
  }

  reset() {
    this.cancel();
    this.seen.clear();
    this.scope = "idle";
    this.nextPlaybackAt = 0;
  }

  private cancel() {
    if (this.pauseTimer !== null) clearTimeout(this.pauseTimer);
    this.pauseTimer = null;
    for (const item of this.pending.splice(0)) item.resolve();
    this.active?.finish();
    this.notifyIdle();
  }

  private notifyIdle() {
    if (!this.active && !this.pending.length) {
      for (const resolve of this.idleWaiters.splice(0)) resolve();
    }
  }

  private playNext() {
    if (this.active || this.pauseTimer !== null) return;
    const remaining = this.nextPlaybackAt - Date.now();
    if (this.pending.length && remaining > 0) {
      this.pauseTimer = setTimeout(() => {
        this.pauseTimer = null;
        this.playNext();
      }, remaining);
      return;
    }
    const item = this.pending.shift();
    if (!item) { this.notifyIdle(); return; }
    let audio: HTMLAudioElement;
    try {
      const langParam =
        (globalThis as { __i18n?: { lang?: string } }).__i18n?.lang === "en"
          ? "&lang=en"
          : "";
      audio = this.createAudio(
        `/api/tts?text=${encodeURIComponent(item.text)}${langParam}`,
      );
    } catch {
      item.resolve();
      this.playNext();
      return;
    }
    let finished = false;
    // Bound synthesis/network stalls and missing ended/error events.
    let deadline = setTimeout(() => finish(), 45000);
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      this.active = null;
      this.nextPlaybackAt = Date.now() + item.pauseAfterMs;
      item.resolve();
      this.playNext();
    };
    this.active = { key: item.key, finish };
    audio.onended = finish;
    audio.onerror = finish;
    try {
      void audio.play().then(() => {
        if (finished) return;
        // Synthesis latency must not consume the time reserved for the sentence.
        clearTimeout(deadline);
        const playbackLimit = Number.isFinite(audio.duration) ? Math.max(45000, (audio.duration + 5) * 1000) : 45000;
        deadline = setTimeout(finish, playbackLimit);
      }).catch(finish);
    } catch { finish(); }
  }
}

export const speech = new SpeechQueue();
export const speak = (text: string, id?: string, options?: SpeechOptions) => speech.speak(text, id, options);
