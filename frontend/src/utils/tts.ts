/** Serializes Supertonic playback within a mission and stage. */
export class SpeechQueue {
  private pending: { text: string; resolve: () => void }[] = [];
  private seen = new Map<string, Promise<void>>();
  private active: { finish: () => void } | null = null;
  private scope = "idle";
  private serial = 0;
  private idleWaiters: (() => void)[] = [];

  private createAudio: (url: string) => HTMLAudioElement;

  constructor(createAudio = (url: string) => new Audio(url)) {
    this.createAudio = createAudio;
  }

  /** Narration follows the screen; stage changes never wait for playback. */
  enterStage(stage: string) {
    if (this.scope === stage) return;
    this.cancel();
    this.scope = stage;
  }

  speak(text: string, id = `interaction-${++this.serial}`, options: { replace?: boolean } = {}): Promise<void> {
    const key = `${this.scope}:${id}`;
    const previous = this.seen.get(key);
    if (previous) return previous;
    // An answer makes the spoken question/hint obsolete, without delaying the UI.
    if (options.replace) this.cancel();
    let resolve!: () => void;
    const done = new Promise<void>((finish) => { resolve = finish; });
    this.seen.set(key, done);
    this.pending.push({ text, resolve });
    // Let React StrictMode cleanup invalidate an effect before any audio request starts.
    queueMicrotask(() => this.playNext());
    return done;
  }

  whenIdle(): Promise<void> {
    if (!this.active && !this.pending.length) return Promise.resolve();
    return new Promise((resolve) => this.idleWaiters.push(resolve));
  }

  reset() {
    this.cancel();
    this.seen.clear();
    this.scope = "idle";
  }

  private cancel() {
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
    if (this.active) return;
    const item = this.pending.shift();
    if (!item) { this.notifyIdle(); return; }
    let audio: HTMLAudioElement;
    try {
      audio = this.createAudio(`/api/tts?text=${encodeURIComponent(item.text)}`);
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
      item.resolve();
      this.playNext();
    };
    this.active = { finish };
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
export const speak = (text: string, id?: string, options?: { replace?: boolean }) => speech.speak(text, id, options);
