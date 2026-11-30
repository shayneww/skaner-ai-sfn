// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanResult, ScanStage } from "../types/scanner";
import { translateDetectionLabel } from "../utils/scanner";
import { speak } from "../utils/tts";
import { playError, playSuccess } from "../utils/sfx";
import Mascot from "./Mascot";

export type ChallengeStage = Extract<ScanStage, "scanning" | "activation_grid" | "yolo_result" | "gradcam_result" | "gemini_result">;

const challenges = {
  scanning: {
    title: "Znajdź kosmiczną krawędź",
    instruction: "Wskaż jasną, pionową linię po środku:",
    explanation: "Taką prostą cechę może wykrywać filtr. Wiele cech pomaga później rozpoznawać kształty.",
    hint: "Pionowa linia biegnie z góry do dołu — odszukaj trzy jasne piksele ułożone w środkowej kolumnie.",
  },
  activation_grid: {
    title: "Przepływ informacji w sieci neuronowej",
    instruction: "Uruchom warstwy po kolei: piksele → cechy → rozpoznanie. Dotknij trzech stacji!",
    explanation: "Warstwy sieci przekazują informacje dalej: sztuczne neurony sumują swoje głosy i wspólnie podejmują decyzję!",
    hint: "Rozpocznij od warstwy wejściowej (piksele), przejdź przez warstwę ukrytą (cechy), aż do decyzji modelu.",
  },
  gemini_result: {
    title: "Fakt czy halucynacja?",
    instruction: "Który element opisu jest zmyśloną fantazją (halucynacją AI), a nie prawdziwą obserwacją z kamery?",
    explanation: "Gdy sztuczna inteligencja zmyśla rzeczy, których nie ma na zdjęciu, nazywamy to halucynacją! Dlatego warto sprawdzać odpowiedzi AI.",
    hint: "Odróżnij to, co zmierzyła kamera i model detekcji, od wymyślonych cech fantastycznych.",
  },
  yolo_result: {
    title: "Weryfikacja pewności modelu",
    instruction: "Sprawdź wynik detekcji. Czy wysoki wskaźnik pewności modelu (np. 90%) gwarantuje bezbłędne rozpoznanie?",
    explanation: "Nawet gdy sztuczna inteligencja podaje wysoki procent pewności, może się pomylić! Dlatego człowiek zawsze sprawdza jej odpowiedzi.",
    hint: "Pomyśl o nietypowym oświetleniu lub podobnych przedmiotach — czy model może być pewny błędnej odpowiedzi?",
  },
  gradcam_result: {
    title: "Odkryj mapę ciepła",
    instruction: "Co oznaczają cieplejsze barwy?",
    explanation: "Ciepłe barwy (czerwienie i żółcie) wskazują najważniejsze miejsca na zdjęciu — to one zaważyły na decyzji sztucznej inteligencji.",
    hint: "Mapa nie mierzy temperatury fizycznej przedmiotu — kolory obrazują matematyczną wagę uwagi algorytmu.",
  },
} as const;

const challengeStages: ChallengeStage[] = ["scanning", "yolo_result", "gradcam_result", "activation_grid", "gemini_result"];

const pixelPatterns = [
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
  [0, 1, 0, 0, 1, 0, 0, 1, 0],
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
];

export function ScienceChallenge({ stage, scanResult, imageUrl, bonusXp, onComplete }: {
  stage: ChallengeStage;
  scanResult: ScanResult | null;
  imageUrl: string | null;
  bonusXp: number;
  onComplete: (correct: boolean) => void;
}) {
  const [answer, setAnswer] = useState<number | null>(null);
  const [activatedLayers, setActivatedLayers] = useState(0);
  const [hint, setHint] = useState("");
  const [mapOpacity, setMapOpacity] = useState(50);
  const [seenPhoto, setSeenPhoto] = useState(false);
  const [seenMap, setSeenMap] = useState(false);
  const [pixelMode, setPixelMode] = useState<"choose" | "build">("choose");
  const [drawnPixels, setDrawnPixels] = useState<boolean[]>(Array(9).fill(false));
  const completedRef = useRef(false);
  const attemptRef = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const challenge = challenges[stage];
  const instruction = stage === "scanning" && pixelMode === "build"
    ? "Zapal piksele, aby zbudować pionową linię pośrodku. Potem sprawdź swój wzór — tak odkrywamy proste cechy obrazu!"
    : challenge.instruction;
  const solved = stage === "activation_grid" ? activatedLayers === 3 : answer !== null;
  const correct = stage === "activation_grid" ? solved : answer === 1;
  const detection = scanResult?.detections?.[0];
  const confidence = detection && Number.isFinite(detection.confidence) ? Math.round(Math.max(0, Math.min(1, detection.confidence)) * 100) : 0;
  const choiceClass = (index: number) => `challenge-option ${answer === index ? `is-selected ${correct ? "is-answer-correct" : "is-answer-retry"}` : ""}`;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [instruction, solved]);

  const finish = useCallback((awardBonus: boolean) => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete(awardBonus);
  }, [onComplete]);

  useEffect(() => {
    if (solved) {
      if (correct) {
        playSuccess();
      } else {
        playError();
      }
      const feedback = correct
        ? stage === "activation_grid" ? "Brawo! Przeszedłeś przez kolejne etapy przetwarzania informacji." : "Brawo! Świetna odpowiedź."
        : "Dobra próba. Sprawdź podpowiedź i spróbuj ponownie.";
      void speak(feedback, `lesson-answer-${stage}-${attemptRef.current}-${answer}-${activatedLayers}`, { replace: true });
    }
  }, [solved, correct, challenge.explanation, challenge.hint, stage, answer, activatedLayers, finish]);

  const showHint = () => {
    setHint(challenge.hint);
    void speak(challenge.hint, `hint-${stage}-${attemptRef.current}`, { replace: true });
  };

  const retry = () => {
    attemptRef.current += 1;
    setAnswer(null);
    setHint(challenge.hint);
    headingRef.current?.focus({ preventScroll: true });
    void speak(challenge.hint, `retry-${stage}-${attemptRef.current}`, { replace: true });
  };

  const compareLayers = (value: number) => {
    setMapOpacity(value);
    if (value <= 10) setSeenPhoto(true);
    if (value >= 90) setSeenMap(true);
  };


  return (
    <section className={`science-playground is-${stage}`} aria-labelledby={`challenge-${stage}`}>
      <div className="science-playground-content">
        <div className="challenge-mission-status">
          <div className="challenge-guide-label">
            <Mascot mood={solved && correct ? "celebrating" : hint || solved ? "curious" : "helpful"} />
            <span>Zadanie {challengeStages.indexOf(stage) + 1} z {challengeStages.length}</span>
          </div>
          <div className="challenge-help-controls">
            <button type="button" onClick={() => speak(instruction, undefined, { replace: true })} aria-label="Odsłuchaj ponownie instrukcję" title="Odsłuchaj instrukcję">🔊</button>
            <button type="button" onClick={showHint} aria-label="Pokaż i przeczytaj podpowiedź" title="Podpowiedź">?</button>
          </div>
          <span>Bonus misji: <strong>{bonusXp} XP</strong></span>
        </div>
        <div className="challenge-progress" aria-label="Postęp zadań naukowych">
          {challengeStages.map((step, index) => <span key={step} className={step === stage ? "is-current" : index < challengeStages.indexOf(stage) ? "is-visited" : ""} aria-current={step === stage ? "step" : undefined} aria-label={`Zadanie ${index + 1}`} />)}
        </div>
        <p className="result-kicker">Twoja kolej, odkrywco</p>
        <h2 ref={headingRef} tabIndex={-1} id={`challenge-${stage}`}>{challenge.title}</h2>
        {!solved && (
          <>
        <p className="challenge-instruction">{instruction}</p>

        {stage === "scanning" && (
          <div className="pixel-laboratory">
            <div className="pixel-mode-controls" role="group" aria-label="Sposób wykonania zadania">
              <button type="button" disabled={solved} aria-pressed={pixelMode === "choose"} onClick={() => setPixelMode("choose")}>🔎 Znajdź wzór</button>
              <button type="button" disabled={solved} aria-pressed={pixelMode === "build"} onClick={() => setPixelMode("build")}>✦ Zbuduj własny wzór</button>
            </div>
            {pixelMode === "choose" ? (
          <div className="challenge-options pixel-options" role="group" aria-label="Wybierz wzór pikseli">
            {pixelPatterns.map((pattern, index) => (
              <button key={index} type="button" className={choiceClass(index)} disabled={solved} aria-pressed={answer === index} onClick={() => setAnswer(index)}>
                <span className="challenge-pixels" aria-hidden="true">
                  {pattern.map((pixel, cell) => <span key={cell} className={pixel ? "is-lit" : ""} style={{ animationDelay: `${cell * .08}s` }} />)}
                </span>
                <span>Wzór {index + 1}</span>
                <span className="challenge-sr-only">{["Pozioma linia", "Pionowa linia", "Ukośna linia"][index]}</span>
              </button>
            ))}
          </div>
            ) : (
              <div className="pixel-builder">
                <div className="pixel-drawing" role="group" aria-label="Narysuj linię: siatka trzy na trzy">
                  {drawnPixels.map((lit, index) => <button key={index} type="button" className={lit ? "is-lit" : ""} aria-label={`Piksel: wiersz ${Math.floor(index / 3) + 1}, kolumna ${index % 3 + 1}`} aria-pressed={lit} disabled={solved} onClick={() => setDrawnPixels(pixels => pixels.map((value, cell) => cell === index ? !value : value))} />)}
                </div>
                <div className="pixel-builder-actions">
                  <span>Włączone piksele: {drawnPixels.filter(Boolean).length} / 9</span>
                  <button type="button" className="primary-button" disabled={solved || !drawnPixels.some(Boolean)} onClick={() => setAnswer(drawnPixels.every((lit, index) => lit === Boolean(pixelPatterns[1][index])) ? 1 : 0)}>Sprawdź mój wzór</button>
                  <button type="button" className="secondary-button" disabled={solved || !drawnPixels.some(Boolean)} onClick={() => setDrawnPixels(Array(9).fill(false))}>Wyczyść piksele</button>
                </div>
              </div>
            )}
          </div>
        )}

        {stage === "activation_grid" && (
          <div className="challenge-network" role="group" aria-label="Uruchom warstwy po kolei">
            {["Piksele", "Cechy", "Rozpoznanie"].map((label, index) => (
              <button key={label} type="button" className={`challenge-station ${index < activatedLayers ? "is-powered" : ""} ${index === activatedLayers ? "is-next" : ""}`} disabled={index < activatedLayers || solved} aria-label={`${index + 1}. ${label}`} onClick={() => {
                if (index === activatedLayers) {
                  setActivatedLayers(index + 1);
                  if (index < 2) void speak(`Teraz uruchom stację: ${["Piksele", "Cechy", "Rozpoznanie"][index + 1]}.`, `station-${index}`, { replace: true });
                  setHint(index < 2 ? `Sygnał dotarł! Teraz uruchom stację: ${["Piksele", "Cechy", "Rozpoznanie"][index + 1]}.` : "");
                } else {
                  setHint(`Najpierw uruchom stację: ${["Piksele", "Cechy", "Rozpoznanie"][activatedLayers]}.`);
                }
              }}>
                <span className="challenge-node">{index < activatedLayers ? "✓" : index + 1}</span>
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        )}

        {stage === "gemini_result" && (
          <>
            <div className="challenge-task-badge" aria-hidden="true">✨ Twoje zadanie: wskaż halucynację AI</div>
            <div className="challenge-options story-options" role="group" aria-label="Wskaż fantastyczną opowieść">
              {["Aparat zrobił zdjęcie przedmiotu.", "Artefakt otwiera portale do innej galaktyki."].map((option, index) => (
                <button key={option} type="button" className={`${choiceClass(index)} challenge-btn-story`} disabled={solved} aria-pressed={answer === index} onClick={() => setAnswer(index)}>
                  <span className="choice-indicator" aria-hidden="true">{index === 0 ? "📷 Prawda:" : "🪐 Halucynacja:"}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {stage === "yolo_result" && (
          <>
            <div className="challenge-observation">
              {imageUrl && <img src={imageUrl} alt="Twoje zdjęcie użyte do rozpoznania" />}
              <div className="confidence-radar">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="49" className="radar-orbit" />
                  <circle cx="60" cy="60" r="37" className="radar-track" />
                  <circle cx="60" cy="60" r="37" className="radar-value" pathLength="100" strokeDasharray={`${confidence} 100`} />
                </svg>
                <strong>{confidence}%</strong>
              </div>
              <div className="observation-reading">
                <span>Wynik bieżącego skanu</span>
                <strong>{confidence > 0 && detection ? translateDetectionLabel(detection.label) : "Brak pewnego rozpoznania"}</strong>
                <small>Statystyczna pewność modelu.</small>
              </div>
            </div>
            <div className="challenge-task-badge" aria-hidden="true">🎯 Twoje zadanie: wybierz odpowiedź</div>
            <div className="challenge-options confidence-options" role="group" aria-label="Czy AI może się mylić?">
              {["Nie. Wysoki wynik oznacza, że model nigdy się nie myli.", "Tak. Nawet pewny siebie model może się pomylić."].map((option, index) => (
                <button
                  key={option}
                  type="button"
                  className={`${choiceClass(index)} challenge-btn-${index === 0 ? "neg" : "pos"}`}
                  disabled={solved}
                  aria-pressed={answer === index}
                  onClick={() => setAnswer(index)}
                >
                  <span className="choice-indicator">{index === 0 ? "❌" : "✅"}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {stage === "gradcam_result" && imageUrl && scanResult?.explanation_image && (
          <>
            <div className="challenge-comparison">
              <div className="comparison-images">
                <img src={imageUrl} alt="Oryginalne zdjęcie twojego przedmiotu" />
                <img className="comparison-map" src={scanResult.explanation_image} alt="Mapa ciepła dla tego samego zdjęcia" style={{ opacity: mapOpacity / 100 }} />
                <span className="comparison-caption" aria-hidden="true">{mapOpacity < 50 ? "Twoje zdjęcie" : "Mapa ciepła"}</span>
              </div>
              <div className="comparison-controls">
                <button type="button" aria-pressed={mapOpacity === 0} onClick={() => compareLayers(0)}>📷 Zdjęcie {seenPhoto ? "✓" : ""}</button>
                <label htmlFor="activation-opacity" className="challenge-sr-only">Widoczność mapy ciepła w procentach</label>
                <input id="activation-opacity" type="range" min="0" max="100" value={mapOpacity} onChange={event => compareLayers(Number(event.target.value))} aria-valuetext={`${mapOpacity}% mapy ciepła`} />
                <button type="button" aria-pressed={mapOpacity === 100} onClick={() => compareLayers(100)}>🌈 Mapa {seenMap ? "✓" : ""}</button>
              </div>
            </div>
            <div className="challenge-task-badge" aria-hidden="true">🔥 Twoje zadanie: co pokazują barwy?</div>
            <div className="challenge-options confidence-options" role="group" aria-label="Co przedstawiają kolory?">
              {["Pokazują fizyczną temperaturę badanego przedmiotu.", "Wskazują najważniejsze miejsca, na które patrzyła sztuczna inteligencja."].map((option, index) => (
                <button key={option} type="button" className={`${choiceClass(index)} challenge-btn-interactive`} disabled={solved} aria-pressed={answer === index} onClick={() => setAnswer(index)}>
                  <span className="choice-indicator">{index === 0 ? "🌡️" : "🔥"}</span>
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </>
        )}

          </>
        )}

        <div className="challenge-feedback" role="status" aria-live="polite">
          {solved ? (
            <div className={correct ? "challenge-success" : "challenge-discovery"}>
              {correct && <div className="challenge-star-burst" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <span key={index} style={{ rotate: `${index * 60}deg`, animationDelay: `${index * .06}s` }}>✦</span>)}</div>}
              <strong>{correct ? "✦ Kosmicznie! Zadanie wykonane!" : "Jeszcze jedna próba? Dasz radę!"}</strong>
              <p>{correct ? challenge.explanation : challenge.hint}</p>
            </div>
          ) : hint ? <p className="challenge-hint-text">{hint}</p> : null}
        </div>
        <div className="challenge-actions">
          {solved && correct && <button type="button" className="primary-button" onClick={() => finish(true)}>Leć dalej →</button>}
          {solved && !correct && <>
            <button type="button" className="primary-button" onClick={retry}>Spróbuję jeszcze raz ↻</button>
            <button type="button" className="secondary-button" onClick={() => finish(false)}>Przejdź dalej →</button>
          </>}
          {!solved && <button type="button" className="secondary-button" onClick={() => finish(false)}>Pomiń zadanie →</button>}
        </div>
      </div>
    </section>
  );
}
