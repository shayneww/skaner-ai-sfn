// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
declare global {
  var __sfx: {
    playClick: () => void;
    playPop: () => void;
    playSuccess: () => void;
    playError: () => void;
    playMagic: () => void;
  } | undefined;
}

import { speech } from "./tts";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

/** SFX volume is ducked by 55% while Supertonic/TTS narration is actively speaking. */
function getDuckMultiplier(): number {
  try {
    return speech.isSpeaking ? 0.45 : 1.0;
  } catch {
    return 1.0;
  }
}

/** Subtle tactile click for buttons and general interface controls. */
export function playClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const volume = 0.08 * getDuckMultiplier();

    osc.type = "sine";
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.036);
  } catch {
    // Ignore audio synthesis errors on unsupported environments
  }
}

/** Cheerful bubble pop for suggestions, chips, and pixel toggles. */
export function playPop(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const volume = 0.1 * getDuckMultiplier();

    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.05);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.052);
  } catch {
    // Ignore
  }
}

/** Magical ascending chime for correct answers and mission milestones. */
export function playSuccess(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [783.99, 1046.5, 1318.51, 1567.98]; // G5, C6, E6, G6
    const baseVolume = 0.14 * getDuckMultiplier();
    const startTime = ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!ctx) return;
      const noteTime = startTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.exponentialRampToValueAtTime(baseVolume, noteTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.46);
    });
  } catch {
    // Ignore
  }
}

/** Soft, curious non-punitive descending tone for retrying. */
export function playError(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const tones = [
      { freq: 349.23, delay: 0, duration: 0.08 }, // F4
      { freq: 277.18, delay: 0.085, duration: 0.13 }, // Db4
    ];
    const baseVolume = 0.08 * getDuckMultiplier();
    const startTime = ctx.currentTime;

    tones.forEach((tone) => {
      if (!ctx) return;
      const noteTime = startTime + tone.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(tone.freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.exponentialRampToValueAtTime(baseVolume, noteTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + tone.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(noteTime);
      osc.stop(noteTime + tone.duration + 0.01);
    });
  } catch {
    // Ignore
  }
}

/** Sparkling cosmic sweep for mission start and grand discoveries. */
export function playMagic(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]; // C5 to G6
    const baseVolume = 0.12 * getDuckMultiplier();
    const startTime = ctx.currentTime;

    notes.forEach((freq, idx) => {
      if (!ctx) return;
      const noteTime = startTime + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.0001, noteTime);
      gain.gain.exponentialRampToValueAtTime(baseVolume, noteTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(noteTime);
      osc.stop(noteTime + 0.52);
    });
  } catch {
    // Ignore
  }
}

// Bind to globalThis for safe invocation from any component or AST-isolated function
if (typeof globalThis !== "undefined") {
  (
    globalThis as unknown as {
      __sfx?: {
        playClick: typeof playClick;
        playPop: typeof playPop;
        playSuccess: typeof playSuccess;
        playError: typeof playError;
        playMagic: typeof playMagic;
      };
    }
  ).__sfx = {
    playClick,
    playPop,
    playSuccess,
    playError,
    playMagic,
  };
}

/**
 * Initializes global click SFX listener across the application.
 * Ensures every button, link, and interactive control gives immediate audio feedback.
 */
export function initGlobalSfx(): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  const handlePointerDown = (event: PointerEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    if (
      target.closest(
        "button:disabled, input:disabled, select:disabled, [aria-disabled='true']",
      )
    ) {
      return;
    }

    const interactive = target.closest<HTMLElement>(
      "button, [role='button'], input[type='button'], input[type='submit'], select, a[href], .prediction-chip, .challenge-option, .heatmap-quiz-option",
    );

    if (interactive) {
      // Warm up audio context on user interaction
      getAudioContext();

      if (
        interactive.classList.contains("prediction-chip") ||
        interactive.closest(".pixel-drawing")
      ) {
        playPop();
      } else {
        playClick();
      }
    }
  };

  document.addEventListener("pointerdown", handlePointerDown, { passive: true });
  return () => {
    document.removeEventListener("pointerdown", handlePointerDown);
  };
}
