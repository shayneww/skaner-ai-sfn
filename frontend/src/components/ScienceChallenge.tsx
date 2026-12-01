// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanResult, ScanStage } from "../types/scanner";
import { translateDetectionLabel } from "../utils/scanner";
import { speak } from "../utils/tts";
import { playError, playSuccess } from "../utils/sfx";
import { useLanguage } from "../utils/i18n";
import Mascot from "./Mascot";

export type ChallengeStage = Extract<
  ScanStage,
  "scanning" | "activation_grid" | "yolo_result" | "gradcam_result" | "gemini_result"
>;

const challengeStages: ChallengeStage[] = [
  "scanning",
  "yolo_result",
  "gradcam_result",
  "activation_grid",
  "gemini_result",
];

const pixelPatterns = [
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
  [0, 1, 0, 0, 1, 0, 0, 1, 0],
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
];

export function ScienceChallenge({
  stage,
  scanResult,
  imageUrl,
  bonusXp,
  onComplete,
}: {
  stage: ChallengeStage;
  scanResult: ScanResult | null;
  imageUrl: string | null;
  bonusXp: number;
  onComplete: (correct: boolean) => void;
}) {
  const { lang, t } = useLanguage();
  const c = t.challenge;
  const [answer, setAnswer] = useState<number | null>(null);
  const [activatedLayers, setActivatedLayers] = useState(0);
  const [hint, setHint] = useState("");
  const [mapOpacity, setMapOpacity] = useState(50);
  const [seenPhoto, setSeenPhoto] = useState(false);
  const [seenMap, setSeenMap] = useState(false);
  const [pixelMode, setPixelMode] = useState<"choose" | "build">("choose");
  const [drawnPixels, setDrawnPixels] = useState<boolean[]>(
    Array(9).fill(false),
  );
  const completedRef = useRef(false);
  const attemptRef = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const challenge = c.stages[stage];
  const instruction =
    stage === "scanning" && pixelMode === "build"
      ? c.buildInstruction
      : challenge.instruction;
  const solved =
    stage === "activation_grid" ? activatedLayers === 3 : answer !== null;
  const correct = stage === "activation_grid" ? solved : answer === 1;
  const detection = scanResult?.detections?.[0];
  const confidence =
    detection && Number.isFinite(detection.confidence)
      ? Math.round(Math.max(0, Math.min(1, detection.confidence)) * 100)
      : 0;
  const choiceClass = (index: number) =>
    `challenge-option ${answer === index ? `is-selected ${correct ? "is-answer-correct" : "is-answer-retry"}` : ""}`;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, [instruction, solved]);

  const finish = useCallback(
    (awardBonus: boolean) => {
      if (completedRef.current) return;
      completedRef.current = true;
      onComplete(awardBonus);
    },
    [onComplete],
  );

  useEffect(() => {
    if (solved) {
      if (correct) {
        playSuccess();
      } else {
        playError();
      }
      const feedback = correct
        ? stage === "activation_grid"
          ? c.ttsCorrectActivation
          : c.ttsCorrectDefault
        : c.ttsRetry;
      void speak(
        feedback,
        `lesson-answer-${stage}-${attemptRef.current}-${answer}-${activatedLayers}`,
        { replace: true },
      );
    }
  }, [
    solved,
    correct,
    c.ttsCorrectActivation,
    c.ttsCorrectDefault,
    c.ttsRetry,
    stage,
    answer,
    activatedLayers,
    finish,
  ]);

  const showHint = () => {
    setHint(challenge.hint);
    void speak(challenge.hint, `hint-${stage}-${attemptRef.current}`, {
      replace: true,
    });
  };

  const retry = () => {
    attemptRef.current += 1;
    setAnswer(null);
    setHint(challenge.hint);
    headingRef.current?.focus({ preventScroll: true });
    void speak(challenge.hint, `retry-${stage}-${attemptRef.current}`, {
      replace: true,
    });
  };

  const compareLayers = (value: number) => {
    setMapOpacity(value);
    if (value <= 10) setSeenPhoto(true);
    if (value >= 90) setSeenMap(true);
  };

  return (
    <section
      className={`science-playground is-${stage}`}
      aria-labelledby={`challenge-${stage}`}
    >
      <div className="science-playground-content">
        <div className="challenge-mission-status">
          <div className="challenge-guide-label">
            <Mascot
              mood={
                solved && correct
                  ? "celebrating"
                  : hint || solved
                    ? "curious"
                    : "helpful"
              }
            />
            <span>
              {c.taskCounter(
                challengeStages.indexOf(stage) + 1,
                challengeStages.length,
              )}
            </span>
          </div>
          <div className="challenge-help-controls">
            <button
              type="button"
              onClick={() => speak(instruction, undefined, { replace: true })}
              aria-label={c.replayInstructionAria}
              title={c.replayInstructionTitle}
            >
              🔊
            </button>
            <button
              type="button"
              onClick={showHint}
              aria-label={c.showHintAria}
              title={c.showHintTitle}
            >
              ?
            </button>
          </div>
          <span>
            {c.missionBonusLabel} <strong>{bonusXp} XP</strong>
          </span>
        </div>
        <div className="challenge-progress" aria-label={c.progressAria}>
          {challengeStages.map((step, index) => (
            <span
              key={step}
              className={
                step === stage
                  ? "is-current"
                  : index < challengeStages.indexOf(stage)
                    ? "is-visited"
                    : ""
              }
              aria-current={step === stage ? "step" : undefined}
              aria-label={c.taskIndexAria(index + 1)}
            />
          ))}
        </div>
        <p className="result-kicker">{c.yourTurnKicker}</p>
        <h2 ref={headingRef} tabIndex={-1} id={`challenge-${stage}`}>
          {challenge.title}
        </h2>
        {!solved && (
          <>
            <p className="challenge-instruction">{instruction}</p>

            {stage === "scanning" && (
              <div className="pixel-laboratory">
                <div
                  className="pixel-mode-controls"
                  role="group"
                  aria-label={c.pixelModeGroupAria}
                >
                  <button
                    type="button"
                    disabled={solved}
                    aria-pressed={pixelMode === "choose"}
                    onClick={() => setPixelMode("choose")}
                  >
                    {c.findPatternBtn}
                  </button>
                  <button
                    type="button"
                    disabled={solved}
                    aria-pressed={pixelMode === "build"}
                    onClick={() => setPixelMode("build")}
                  >
                    {c.buildPatternBtn}
                  </button>
                </div>
                {pixelMode === "choose" ? (
                  <div
                    className="challenge-options pixel-options"
                    role="group"
                    aria-label={c.choosePatternGroupAria}
                  >
                    {pixelPatterns.map((pattern, index) => (
                      <button
                        key={index}
                        type="button"
                        className={choiceClass(index)}
                        disabled={solved}
                        aria-pressed={answer === index}
                        onClick={() => setAnswer(index)}
                      >
                        <span className="challenge-pixels" aria-hidden="true">
                          {pattern.map((pixel, cell) => (
                            <span
                              key={cell}
                              className={pixel ? "is-lit" : ""}
                              style={{ animationDelay: `${cell * 0.08}s` }}
                            />
                          ))}
                        </span>
                        <span>{c.patternLabel(index + 1)}</span>
                        <span className="challenge-sr-only">
                          {c.patternSrLabels[index]}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="pixel-builder">
                    <div
                      className="pixel-drawing"
                      role="group"
                      aria-label={c.drawGridAria}
                    >
                      {drawnPixels.map((lit, index) => (
                        <button
                          key={index}
                          type="button"
                          className={lit ? "is-lit" : ""}
                          aria-label={c.pixelCellAria(
                            Math.floor(index / 3) + 1,
                            (index % 3) + 1,
                          )}
                          aria-pressed={lit}
                          disabled={solved}
                          onClick={() =>
                            setDrawnPixels((pixels) =>
                              pixels.map((value, cell) =>
                                cell === index ? !value : value,
                              ),
                            )
                          }
                        />
                      ))}
                    </div>
                    <div className="pixel-builder-actions">
                      <span>
                        {c.litPixelsLabel(drawnPixels.filter(Boolean).length)}
                      </span>
                      <button
                        type="button"
                        className="primary-button"
                        disabled={solved || !drawnPixels.some(Boolean)}
                        onClick={() =>
                          setAnswer(
                            drawnPixels.every(
                              (lit, index) =>
                                lit === Boolean(pixelPatterns[1][index]),
                            )
                              ? 1
                              : 0,
                          )
                        }
                      >
                        {c.checkPatternBtn}
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        disabled={solved || !drawnPixels.some(Boolean)}
                        onClick={() => setDrawnPixels(Array(9).fill(false))}
                      >
                        {c.clearPixelsBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {stage === "activation_grid" && (
              <div
                className="challenge-network"
                role="group"
                aria-label={c.activateLayersAria}
              >
                {c.stationLabels.map((label, index) => (
                  <button
                    key={label}
                    type="button"
                    className={`challenge-station ${index < activatedLayers ? "is-powered" : ""} ${index === activatedLayers ? "is-next" : ""}`}
                    disabled={index < activatedLayers || solved}
                    aria-label={`${index + 1}. ${label}`}
                    onClick={() => {
                      if (index === activatedLayers) {
                        setActivatedLayers(index + 1);
                        if (index < 2)
                          void speak(
                            c.nextStationTts(c.stationLabels[index + 1]),
                            `station-${index}`,
                            { replace: true },
                          );
                        setHint(
                          index < 2
                            ? c.nextStationHint(c.stationLabels[index + 1])
                            : "",
                        );
                      } else {
                        setHint(
                          c.wrongStationHint(c.stationLabels[activatedLayers]),
                        );
                      }
                    }}
                  >
                    <span className="challenge-node">
                      {index < activatedLayers ? "✓" : index + 1}
                    </span>
                    <strong>{label}</strong>
                  </button>
                ))}
              </div>
            )}

            {stage === "gemini_result" && (
              <>
                <div className="challenge-task-badge" aria-hidden="true">
                  {c.storyBadge}
                </div>
                <div
                  className="challenge-options story-options"
                  role="group"
                  aria-label={c.storyGroupAria}
                >
                  {c.storyOptions.map((option, index) => (
                    <button
                      key={option}
                      type="button"
                      className={`${choiceClass(index)} challenge-btn-story`}
                      disabled={solved}
                      aria-pressed={answer === index}
                      onClick={() => setAnswer(index)}
                    >
                      <span className="choice-indicator" aria-hidden="true">
                        {c.storyIndicators[index]}
                      </span>
                      <span>{option}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {stage === "yolo_result" && (
              <>
                <div className="challenge-observation">
                  {imageUrl && <img src={imageUrl} alt={c.yoloPhotoAlt} />}
                  <div className="confidence-radar">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                      <circle cx="60" cy="60" r="49" className="radar-orbit" />
                      <circle cx="60" cy="60" r="37" className="radar-track" />
                      <circle
                        cx="60"
                        cy="60"
                        r="37"
                        className="radar-value"
                        pathLength="100"
                        strokeDasharray={`${confidence} 100`}
                      />
                    </svg>
                    <strong>{confidence}%</strong>
                  </div>
                  <div className="observation-reading">
                    <span>{c.currentScanLabel}</span>
                    <strong>
                      {confidence > 0 && detection
                        ? translateDetectionLabel(detection.label, lang)
                        : c.noConfidentDetection}
                    </strong>
                    <small>{c.statisticalConfidenceSub}</small>
                  </div>
                </div>
                <div className="challenge-task-badge" aria-hidden="true">
                  {c.yoloBadge}
                </div>
                <div
                  className="challenge-options confidence-options"
                  role="group"
                  aria-label={c.yoloGroupAria}
                >
                  {c.yoloOptions.map((option, index) => (
                    <button
                      key={option}
                      type="button"
                      className={`${choiceClass(index)} challenge-btn-${index === 0 ? "neg" : "pos"}`}
                      disabled={solved}
                      aria-pressed={answer === index}
                      onClick={() => setAnswer(index)}
                    >
                      <span className="choice-indicator">
                        {index === 0 ? "❌" : "✅"}
                      </span>
                      <span>{option}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {stage === "gradcam_result" &&
              imageUrl &&
              scanResult?.explanation_image && (
                <>
                  <div className="challenge-comparison">
                    <div className="comparison-images">
                      <img src={imageUrl} alt={c.origPhotoAlt} />
                      <img
                        className="comparison-map"
                        src={scanResult.explanation_image}
                        alt={c.heatmapPhotoAlt}
                        style={{ opacity: mapOpacity / 100 }}
                      />
                      <span className="comparison-caption" aria-hidden="true">
                        {mapOpacity < 50 ? c.captionPhoto : c.captionHeatmap}
                      </span>
                    </div>
                    <div className="comparison-controls">
                      <button
                        type="button"
                        aria-pressed={mapOpacity === 0}
                        onClick={() => compareLayers(0)}
                      >
                        {c.btnPhoto} {seenPhoto ? "✓" : ""}
                      </button>
                      <label
                        htmlFor="activation-opacity"
                        className="challenge-sr-only"
                      >
                        {c.sliderSrLabel}
                      </label>
                      <input
                        id="activation-opacity"
                        type="range"
                        min="0"
                        max="100"
                        value={mapOpacity}
                        onChange={(event) =>
                          compareLayers(Number(event.target.value))
                        }
                        aria-valuetext={c.sliderAriaText(mapOpacity)}
                      />
                      <button
                        type="button"
                        aria-pressed={mapOpacity === 100}
                        onClick={() => compareLayers(100)}
                      >
                        {c.btnMap} {seenMap ? "✓" : ""}
                      </button>
                    </div>
                  </div>
                  <div className="challenge-task-badge" aria-hidden="true">
                    {c.gradcamBadge}
                  </div>
                  <div
                    className="challenge-options confidence-options"
                    role="group"
                    aria-label={c.gradcamGroupAria}
                  >
                    {c.gradcamOptions.map((option, index) => (
                      <button
                        key={option}
                        type="button"
                        className={`${choiceClass(index)} challenge-btn-interactive`}
                        disabled={solved}
                        aria-pressed={answer === index}
                        onClick={() => setAnswer(index)}
                      >
                        <span className="choice-indicator">
                          {index === 0 ? "🌡️" : "🔥"}
                        </span>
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
            <div
              className={correct ? "challenge-success" : "challenge-discovery"}
            >
              {correct && (
                <div className="challenge-star-burst" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, index) => (
                    <span
                      key={index}
                      style={{
                        rotate: `${index * 60}deg`,
                        animationDelay: `${index * 0.06}s`,
                      }}
                    >
                      ✦
                    </span>
                  ))}
                </div>
              )}
              <strong>
                {correct ? c.solvedSuccessTitle : c.solvedRetryTitle}
              </strong>
              <p>{correct ? challenge.explanation : challenge.hint}</p>
            </div>
          ) : hint ? (
            <p className="challenge-hint-text">{hint}</p>
          ) : null}
        </div>
        <div className="challenge-actions">
          {solved && correct && (
            <button
              type="button"
              className="primary-button"
              onClick={() => finish(true)}
            >
              {c.flyOnBtn}
            </button>
          )}
          {solved && !correct && (
            <>
              <button type="button" className="primary-button" onClick={retry}>
                {c.retryBtn}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => finish(false)}
              >
                {c.continueBtn}
              </button>
            </>
          )}
          {!solved && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => finish(false)}
            >
              {c.skipTaskBtn}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
