// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import confetti from "canvas-confetti";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import usLogo from "../assets/uniwersytet-slaski_logo_na_osi_biale.svg";

import type {
  ArtifactCard,
  LeaderboardAddResponse,
  ScanResult,
  ScanStage,
} from "../types/scanner";

import {
  missionSteps,
  scanStageDurationsMs,
  scienceFacts,
  stageCopy,
  stageMessages,
  stageSubtitle,
  stageTransitions,
  ttsLines,
} from "../constants/scanner";

import { ExplorerCorner } from "../components/ExplorerCorner";
import Mascot, { type MascotMood } from "../components/Mascot";
import AuthorsNotice from "../components/AuthorsNotice";
import {
  ScienceChallenge,
  type ChallengeStage,
} from "../components/ScienceChallenge";
import { ScienceIllustration } from "../components/ScienceIllustration";
import { yoloModels } from "../constants/models";
import {
  addInteractionBonus,
  checkPredictionAnswer,
  getArtifactXp,
  getTotalXp,
  type PredictionCheckResult,
} from "../utils/scoring";
import { speak, speech } from "../utils/tts";

import {
  getCardRarityClass,
  getLeaderboardPosition,
  getMissionStepIndex,
  getScreenMode,
  translateDetectionLabel,
  wait,
} from "../utils/scanner";

const HEATMAP_QUIZ_FEEDBACK_MS = 3600;

const heatmapQuizOptions = [
  {
    id: "important-areas",
    label: "🔥 Obszary obrazu, które najbardziej wpłynęły na decyzję AI",
  },
  {
    id: "cold-object",
    label: "❄️ Fizyczną temperaturę powierzchni przedmiotu",
  },
  { id: "object-weight", label: "⚖️ Masę i wagę zeskanowanego obiektu" },
  { id: "xp-points", label: "⭐ Punkty bonusowe dla gracza" },
] as const;

const PREDICTION_SUGGESTIONS = [
  { id: "telefon", label: "📱 Telefon" },
  { id: "butelka", label: "🍾 Butelka" },
  { id: "kubek", label: "☕ Kubek" },
  { id: "myszka", label: "🖱️ Myszka" },
  { id: "pilot", label: "🎮 Pilot" },
  { id: "książka", label: "📚 Książka" },
  { id: "klawiatura", label: "⌨️ Klawiatura" },
  { id: "zegar", label: "⌚ Zegarek" },
] as const;

const SCIENTIFIC_NICKNAMES = [
  "Odkrywca ŚFN",
  "Profesor Pixel",
  "Badacz Neuronów",
  "Cyfrowy Mistrz",
  "Mistrz Algorytmów",
  "Młody Naukowiec",
  "Kosmiczny Inżynier",
  "Eksplorator AI",
] as const;

// Mina robota-przewodnika dla każdego etapu misji.
const stageMoods: Record<ScanStage, MascotMood> = {
  idle: "helpful",
  waiting: "helpful",
  object_detected: "surprised",
  prediction: "curious",
  scanning: "thinking",
  yolo_result: "happy",
  heatmap_quiz: "curious",
  gradcam_result: "helpful",
  activation_grid: "thinking",
  gemini_result: "thinking",
  card_result: "celebrating",
  error: "concerned",
};

const highFiveLines = [
  "Piątka! 👋 Miło Cię widzieć, odkrywco!",
  "Juhu! Gotowy na kosmiczną misję? 🚀",
  "Ale masz moc! Kładziesz coś na skanerze? 🛰️",
  "Jeszcze raz! Uwielbiam przybijać piątki. ✨",
];

/* Pierwszy kontakt z robotem: dziecko klika, robot odpowiada i sypią się iskry.
   Stan żyje w tym małym komponencie, więc klik nie przerenderowuje strony. */
function HeroHighFive() {
  const [lineIndex, setLineIndex] = useState<number | null>(null);

  const highFive = (event: React.MouseEvent<HTMLButtonElement>) => {
    setLineIndex((current) => ((current ?? -1) + 1) % highFiveLines.length);
    const rect = event.currentTarget.getBoundingClientRect();
    confetti({
      particleCount: 28,
      spread: 62,
      origin: {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: rect.top / window.innerHeight,
      },
      colors: ["#8bf4ff", "#ffe78a", "#ff8ad8"],
    });
  };

  return (
    <div className="hero-high-five">
      <Mascot variant="hero" mood="welcome" />
      <button type="button" className="high-five-button" onClick={highFive}>
        👋 Przybij piątkę!
      </button>
      {lineIndex !== null && (
        <p key={lineIndex} className="high-five-line" role="status">
          {highFiveLines[lineIndex]}
        </p>
      )}
    </div>
  );
}

function UnifiedTip({
  stage,
  detail,
  hasCapturedImage,
}: {
  stage: ScanStage;
  detail: string;
  hasCapturedImage: boolean;
}) {
  const fact = scienceFacts[stage];

  let bodyText = fact?.body;
  if (stage === "object_detected" && !hasCapturedImage) {
    bodyText =
      "Skaner zaraz automatycznie wykona zdjęcie i rozpocznie analizę.";
  }

  return (
    <aside className="companion-tip" aria-label="Wskazówka od robota">
      <Mascot mood={stageMoods[stage]} />
      <div className="unified-tip companion-bubble">
        <div className="unified-tip-header">
          <p className="unified-tip-title">CZY WIEDZIAŁEŚ?</p>
        </div>
        <div className="unified-tip-content">
          <p className="unified-tip-detail" aria-live="polite">
            {detail}
          </p>
          {fact && (
            <div className="unified-tip-fact">
              <span className="unified-tip-fact-emoji" aria-hidden="true">
                {fact.emoji}
              </span>
              <p>
                <strong>{fact.title}:</strong> {bodyText}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

function FeatureHandoff() {
  const [passed, setPassed] = useState(false);
  const passedRef = useRef(false);
  const passFeatures = useCallback(() => {
    if (passedRef.current) return;
    passedRef.current = true;
    setPassed(true);
    void speak("Cechy wędrują dalej przez sieć. Świetnie!", "feature-handoff", {
      replace: true,
    });
  }, []);

  return (
    <ScienceIllustration
      stage="activation_grid"
      onActivate={passFeatures}
      activated={passed}
    />
  );
}

function StageFlashBanner({
  stage,
  flashKey,
  isTransitioning,
}: {
  stage: ScanStage;
  flashKey: number;
  isTransitioning: boolean;
}) {
  const meta = stageTransitions[stage];
  if (!meta) return null;

  return (
    <div
      key={flashKey}
      className="stage-flash-banner"
      aria-hidden={
        stage === "activation_grid" && isTransitioning ? undefined : true
      }
    >
      <div className="science-transition-panel">
        <p className="stage-flash-label">
          {meta.emoji} {meta.label}
        </p>
        {stage === "activation_grid" && isTransitioning ? (
          <FeatureHandoff />
        ) : (
          <ScienceIllustration stage={stage} />
        )}
        <p className="stage-flash-kid">{meta.kidLine}</p>
        <span className="science-transition-track" />
      </div>
    </div>
  );
}

const NN_L1_DELAYS = Array.from({ length: 5 }, (_, i) =>
  Array.from(
    { length: 8 },
    (_, j) => `${(((i * 7 + j * 13) % 20) / 10).toFixed(1)}s`,
  ),
);
const NN_L2_DELAYS = Array.from({ length: 8 }, (_, i) =>
  Array.from(
    { length: 6 },
    (_, j) => `${(1 + ((i * 11 + j * 7) % 20) / 10).toFixed(1)}s`,
  ),
);
const NN_L3_DELAYS = Array.from({ length: 6 }, (_, i) =>
  Array.from(
    { length: 3 },
    (_, j) => `${(2 + ((i * 13 + j * 5) % 20) / 10).toFixed(1)}s`,
  ),
);
const NN_NODE_DELAYS = {
  n1: Array.from(
    { length: 5 },
    (_, i) => `${(((i * 9) % 10) / 10).toFixed(1)}s`,
  ),
  n2: Array.from(
    { length: 8 },
    (_, i) => `${(0.5 + ((i * 7) % 10) / 10).toFixed(1)}s`,
  ),
  n3: Array.from(
    { length: 6 },
    (_, i) => `${(1 + ((i * 5) % 10) / 10).toFixed(1)}s`,
  ),
  n4: Array.from(
    { length: 3 },
    (_, i) => `${(1.5 + ((i * 3) % 10) / 10).toFixed(1)}s`,
  ),
};

const FEATURE_MAP_MATRIX_VALUES = Array.from({ length: 48 }, (_, i) =>
  Number((((i * 17 + 23) % 100) / 100).toFixed(2)),
);

function ActivationGridOverlay() {
  return (
    <div className="activation-overlay scientific-mode">
      <div className="scientific-header">
        <p className="kicker">Głęboka Sieć Neuronowa</p>
        <p className="sub">Proste cechy → kolejne warstwy → rozpoznanie</p>
      </div>

      <svg
        className="neural-svg"
        viewBox="0 0 500 240"
        preserveAspectRatio="xMidYMid meet"
      >
        <g className="nn-lines">
          {NN_L1_DELAYS.map((row, i) =>
            row.map((delay, j) => (
              <line
                key={`l1-${i}-${j}`}
                x1="80"
                y1={40 + i * 40}
                x2="180"
                y2={30 + j * 26}
                className="nn-line"
                style={{ animationDelay: delay }}
              />
            )),
          )}
          {NN_L2_DELAYS.map((row, i) =>
            row.map((delay, j) => (
              <line
                key={`l2-${i}-${j}`}
                x1="180"
                y1={30 + i * 26}
                x2="320"
                y2={45 + j * 30}
                className="nn-line"
                style={{ animationDelay: delay }}
              />
            )),
          )}
          {NN_L3_DELAYS.map((row, i) =>
            row.map((delay, j) => (
              <line
                key={`l3-${i}-${j}`}
                x1="320"
                y1={45 + i * 30}
                x2="420"
                y2={60 + j * 60}
                className="nn-line"
                style={{ animationDelay: delay }}
              />
            )),
          )}
        </g>

        <g className="nn-nodes">
          {NN_NODE_DELAYS.n1.map((delay, i) => (
            <circle
              key={`n1-${i}`}
              cx="80"
              cy={40 + i * 40}
              r="6"
              className="nn-node input-node"
              style={{ animationDelay: delay }}
            />
          ))}
          {NN_NODE_DELAYS.n2.map((delay, i) => (
            <circle
              key={`n2-${i}`}
              cx="180"
              cy={30 + i * 26}
              r="5"
              className="nn-node hidden-node"
              style={{ animationDelay: delay }}
            />
          ))}
          {NN_NODE_DELAYS.n3.map((delay, i) => (
            <circle
              key={`n3-${i}`}
              cx="320"
              cy={45 + i * 30}
              r="5"
              className="nn-node hidden-node"
              style={{ animationDelay: delay }}
            />
          ))}
          {NN_NODE_DELAYS.n4.map((delay, i) => (
            <circle
              key={`n4-${i}`}
              cx="420"
              cy={60 + i * 60}
              r="8"
              className="nn-node output-node"
              style={{ animationDelay: delay }}
            />
          ))}
        </g>
      </svg>

      <div className="matrix-rain">
        <p>
          Punkty reprezentują sztuczne neurony, a linie to wagi połączeń
          synaptycznych.
        </p>
        <p>
          Warstwy splotowe i gęste przekazują sygnał aż do wyliczenia decyzji
          klasyfikatora.
        </p>
      </div>
    </div>
  );
}

function GeminiOverlay({ imageUrl }: { imageUrl: string }) {
  return (
    <div className="gemini-overlay">
      <img src={imageUrl} alt="" />
      <div className="gemini-sparkles">✨</div>
      <div
        className="spinner"
        style={{
          borderColor: "var(--moon)",
          borderTopColor: "transparent",
          margin: "8px 0",
        }}
      ></div>
      <p>Tworzę Kartę Odkrywcy...</p>
    </div>
  );
}

function CnnScannerOverlay({
  imageUrl,
  outCanvasRef,
}: {
  imageUrl: string;
  outCanvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  const GRID_SIZE = 40;
  const KERNEL_SIZE = 16;
  const STRIDE = 2;
  const OUTPUT_SIZE = Math.floor((GRID_SIZE - KERNEL_SIZE) / STRIDE) + 1;
  const SCAN_SPEED_MS = 60;

  const kernelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!imageUrl || !kernelRef.current || !outCanvasRef?.current) return;

    const canvas = outCanvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    let interval: ReturnType<typeof setInterval>;
    const pos = { x: 0, y: 0 };
    const inputPixels: { r: number; g: number; b: number }[] = [];

    const img = new Image();
    img.onload = () => {
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = GRID_SIZE;
      tempCanvas.height = GRID_SIZE;
      const tempCtx = tempCanvas.getContext("2d");
      if (!tempCtx) return;

      tempCtx.drawImage(img, 0, 0, GRID_SIZE, GRID_SIZE);
      const data = tempCtx.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        inputPixels.push({
          r: Math.round(r * 0.8 + gray * 0.2),
          g: Math.round(g * 0.8 + gray * 0.2),
          b: Math.round(b * 0.8 + gray * 0.2),
        });
      }

      canvas.width = OUTPUT_SIZE;
      canvas.height = OUTPUT_SIZE;
      ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

      interval = setInterval(() => {
        if (kernelRef.current) {
          kernelRef.current.style.transform = `translate3d(${(pos.x / KERNEL_SIZE) * 100}%, ${(pos.y / KERNEL_SIZE) * 100}%, 0)`;
        }

        const outX = Math.floor(pos.x / STRIDE);
        const outY = Math.floor(pos.y / STRIDE);
        const safeY = Math.min(pos.y + 7, GRID_SIZE - 1);
        const safeX = Math.min(pos.x + 7, GRID_SIZE - 1);

        const pixel = inputPixels[safeY * GRID_SIZE + safeX];
        if (pixel) {
          ctx.fillStyle = `rgb(${pixel.r}, ${pixel.g}, ${pixel.b})`;
          ctx.fillRect(outX, outY, 1, 1);
        }

        pos.x += STRIDE;
        if (pos.x > GRID_SIZE - KERNEL_SIZE) {
          pos.x = 0;
          pos.y += STRIDE;
        }

        if (pos.y > GRID_SIZE - KERNEL_SIZE) {
          clearInterval(interval);
          if (kernelRef.current) kernelRef.current.style.opacity = "0";
        }
      }, SCAN_SPEED_MS);
    };
    img.src = imageUrl;

    return () => clearInterval(interval);
  }, [imageUrl]);

  return (
    <div className="cnn-overlay">
      <img src={imageUrl} className="cnn-overlay-bg" alt="" />
      <div className="cnn-grid-lines" />

      <div
        ref={kernelRef}
        className="cnn-kernel"
        style={{
          width: `${(KERNEL_SIZE / GRID_SIZE) * 100}%`,
          height: `${(KERNEL_SIZE / GRID_SIZE) * 100}%`,
          transition: `transform ${SCAN_SPEED_MS * 0.85}ms linear`,
        }}
      >
        <div className="cnn-kernel-corner tl" />
        <div className="cnn-kernel-corner tr" />
        <div className="cnn-kernel-corner bl" />
        <div className="cnn-kernel-corner br" />
        <div className="cnn-kernel-laser" />
      </div>
    </div>
  );
}

export default function Scanner() {
  const [serverStatus, setServerStatus] = useState("Łączenie…");
  const [serverOk, setServerOk] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [processStage, setProcessStage] = useState<ScanStage>("idle");
  const [scanView, setScanView] = useState<"intro" | "map">("intro");
  const [mapWasOpened, setMapWasOpened] = useState(false);
  const [cardView, setCardView] = useState<"details" | "save">("details");
  const [educationViewForStage, setEducationViewForStage] = useState<ScanStage | null>(null);
  const presentationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    presentationRef.current?.focus({ preventScroll: true });
  }, [scanView, cardView, educationViewForStage]);
  const [stageDetail, setStageDetail] = useState(stageMessages.idle);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const featureMapCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imageMetrics, setImageMetrics] = useState({
    scaleX: 1,
    scaleY: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const [selectedModel, setSelectedModel] = useState("yolov8");
  const [author, setAuthor] = useState("Odkrywca");
  const [leaderboardPosition, setLeaderboardPosition] = useState<number | null>(
    null,
  );
  const [cardCountdown, setCardCountdown] = useState<number | null>(null);
  const [shuffledHeatmapOptions, setShuffledHeatmapOptions] = useState([
    ...heatmapQuizOptions,
  ]);
  const [stageFlashKey, setStageFlashKey] = useState(0);
  const [titlePopKey, setTitlePopKey] = useState(0);
  const [predictionInput, setPredictionInput] = useState("");
  const [predictionAnswer, setPredictionAnswer] = useState("");
  const [predictionResult, setPredictionResult] =
    useState<PredictionCheckResult | null>(null);
  const [predictionFeedback, setPredictionFeedback] = useState("");
  const [predictionSubmitted, setPredictionSubmitted] = useState(false);
  const [selectedHeatmapAnswer, setSelectedHeatmapAnswer] = useState<
    string | null
  >(null);
  const [heatmapQuizResult, setHeatmapQuizResult] = useState<boolean | null>(
    null,
  );
  const [heatmapQuizFeedback, setHeatmapQuizFeedback] = useState("");
  const [heatmapQuizSubmitted, setHeatmapQuizSubmitted] = useState(false);
  const [bonusXp, setBonusXp] = useState(0);
  const [activeChallenge, setActiveChallenge] = useState<ChallengeStage | null>(
    null,
  );
  const challengeResolverRef = useRef<((correct: boolean) => void) | null>(
    null,
  );

  const selectedModelRef = useRef("yolov8");
  const streamRef = useRef<MediaStream | null>(null);
  const authorRef = useRef("Odkrywca");
  const hasStartedRef = useRef(false);
  const capturedImageRef = useRef<string | null>(null);
  const resultRef = useRef<ScanResult | null>(null);
  const capturePhotoRef = useRef<(isAuto?: boolean) => string | null>(
    () => null,
  );
  const handleScanRef = useRef<(imageDataRaw?: string) => Promise<void> | void>(
    () => undefined,
  );
  const resetScannerFlowRef = useRef<() => void>(() => {});
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previousFrameRef = useRef<Uint8ClampedArray | null>(null);
  const hasMovedRef = useRef(false);
  const countdownStartRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);
  const isScanningRef = useRef(false);
  const predictionResolverRef = useRef<((answer: string) => void) | null>(null);
  const heatmapQuizResolverRef = useRef<(() => void) | null>(null);
  const heatmapQuizTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const predictionSubmittedRef = useRef(false);
  const predictionScoredRef = useRef(false);
  const heatmapQuizScoredRef = useRef(false);
  const bonusXpRef = useRef(0);
  const leaderboardSubmittedRef = useRef(false);
  const leaderboardRequestInFlightRef = useRef(false);

  const screenMode = getScreenMode(hasStarted, processStage);
  const isEducationStage = processStage === "prediction" || processStage === "heatmap_quiz";
  const showStageIntroduction = !isEducationStage || educationViewForStage !== processStage;
  const missionStepIndex = getMissionStepIndex(screenMode, processStage);

  const showLiveCamera =
    !capturedImage &&
    (processStage === "idle" ||
      processStage === "waiting" ||
      processStage === "object_detected");

  const showCapturedFrame = Boolean(capturedImage && !showLiveCamera);
  const showCardResult = Boolean(
    processStage === "card_result" &&
    result?.artifact &&
    !result.artifact.error,
  );
  const [isStageActive, setIsStageActive] = useState(true);
  // Zmienne pomocnicze stanu do sterowania widocznoci elementw
  const isCnnStage = processStage === "scanning" && isStageActive;
  const showYoloBoxes =
    processStage === "yolo_result" &&
    isStageActive &&
    Boolean(result?.detections?.length);
  const showGradcamHeatmap =
    processStage === "gradcam_result" &&
    isStageActive &&
    Boolean(result?.explanation_image);
  const showActivationGrid =
    processStage === "activation_grid" && isStageActive;
  const showGeminiOverlay = processStage === "gemini_result" && isStageActive;
  const trimmedPredictionInput = predictionInput.trim();
  const canSubmitPrediction =
    trimmedPredictionInput.length > 0 && !predictionSubmitted;
  const showYoloFeedback =
    processStage === "yolo_result" &&
    isStageActive &&
    Boolean(predictionFeedback);
  const cardBaseXp = getArtifactXp(result?.artifact);
  const cardTotalXp = getTotalXp(result?.artifact, bonusXp);

  const bumpStageTransition = useCallback((stage: ScanStage) => {
    if (stageTransitions[stage]) {
      setStageFlashKey((k) => k + 1);
    }
    setTitlePopKey((k) => k + 1);
  }, []);

  const clearHeatmapQuizTimeout = useCallback(() => {
    if (heatmapQuizTimeoutRef.current) {
      clearTimeout(heatmapQuizTimeoutRef.current);
      heatmapQuizTimeoutRef.current = null;
    }
  }, []);

  const flowGenerationRef = useRef(0);
  const scanAbortRef = useRef<AbortController | null>(null);

  const resetEducationState = useCallback(() => {
    flowGenerationRef.current += 1;
    scanAbortRef.current?.abort();
    scanAbortRef.current = null;
    speech.reset();
    clearHeatmapQuizTimeout();
    predictionResolverRef.current?.("");
    heatmapQuizResolverRef.current?.();
    challengeResolverRef.current?.(false);
    setPredictionInput("");
    setPredictionAnswer("");
    setPredictionResult(null);
    setPredictionFeedback("");
    setPredictionSubmitted(false);
    setSelectedHeatmapAnswer(null);
    setHeatmapQuizResult(null);
    setHeatmapQuizFeedback("");
    setHeatmapQuizSubmitted(false);
    setShuffledHeatmapOptions(
      [...heatmapQuizOptions].sort(() => Math.random() - 0.5),
    );
    setBonusXp(0);
    setActiveChallenge(null);
    setScanView("intro");
    setMapWasOpened(false);
    setCardView("details");
    setEducationViewForStage(null);
    challengeResolverRef.current = null;
    predictionSubmittedRef.current = false;
    predictionScoredRef.current = false;
    heatmapQuizScoredRef.current = false;
    predictionResolverRef.current = null;
    heatmapQuizResolverRef.current = null;
    bonusXpRef.current = 0;
    leaderboardSubmittedRef.current = false;
    leaderboardRequestInFlightRef.current = false;
  }, [clearHeatmapQuizTimeout]);

  const addEducationBonus = useCallback(() => {
    bonusXpRef.current = addInteractionBonus(bonusXpRef.current);
    setBonusXp(bonusXpRef.current);
  }, []);

  const waitForScienceChallenge = useCallback((stage: ChallengeStage) => {
    setActiveChallenge(stage);
    return new Promise<void>((resolve) => {
      challengeResolverRef.current = () => {
        setActiveChallenge(null);
        resolve();
      };
    });
  }, []);

  const completeScienceChallenge = useCallback((correct: boolean) => {
    const resolve = challengeResolverRef.current;
    challengeResolverRef.current = null;
    resolve?.(correct);
  }, []);

  const waitForPredictionAnswer = useCallback(() => {
    setIsStageActive(true);
    setProcessStage("prediction");
    setStageDetail(
      "Wpisz swój kosmiczny typ. AI analizuje zdjęcie samodzielnie!",
    );
    bumpStageTransition("prediction");

    return new Promise<string>((resolve) => {
      predictionResolverRef.current = resolve;
    });
  }, [bumpStageTransition]);

  const handlePredictionSubmit = useCallback(
    (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      const answer = predictionInput.trim();
      if (!answer || predictionSubmittedRef.current) return;

      globalThis.__sfx?.playPop?.();
      predictionSubmittedRef.current = true;
      setPredictionSubmitted(true);
      setPredictionInput(answer);
      setPredictionAnswer(answer);
      const resolve = predictionResolverRef.current;
      predictionResolverRef.current = null;
      resolve?.(answer);
    },
    [predictionInput],
  );

  const scorePredictionAnswer = useCallback(
    (answer: string, scanResult: ScanResult) => {
      if (predictionScoredRef.current) return;
      predictionScoredRef.current = true;

      const checkResult = checkPredictionAnswer(answer, scanResult);
      setPredictionResult(checkResult);
      if (checkResult === "correct") {
        globalThis.__sfx?.playSuccess?.();
        addEducationBonus();
        setPredictionFeedback("🎉 Super! AI też to zobaczyło! +25 XP");
        return;
      }
      setPredictionFeedback(
        checkResult === "incorrect"
          ? "🤖 AI zobaczyło coś innego!"
          : "✨ Zobaczmy, co odkryło AI!",
      );
    },
    [addEducationBonus],
  );

  const waitForHeatmapQuizAnswer = useCallback(() => {
    setIsStageActive(true);
    setSelectedHeatmapAnswer(null);
    setHeatmapQuizResult(null);
    setHeatmapQuizFeedback("");
    setHeatmapQuizSubmitted(false);
    setShuffledHeatmapOptions(
      [...heatmapQuizOptions].sort(() => Math.random() - 0.5),
    );
    setProcessStage("heatmap_quiz");
    setStageDetail("Kolorowa mapa pokaże, na co patrzyła AI podczas decyzji.");
    bumpStageTransition("heatmap_quiz");

    return new Promise<void>((resolve) => {
      heatmapQuizResolverRef.current = resolve;
    });
  }, [bumpStageTransition]);

  const handleHeatmapQuizAnswer = useCallback(
    (answerId: string) => {
      if (heatmapQuizScoredRef.current) return;

      const isCorrect = answerId === "important-areas";
      heatmapQuizScoredRef.current = true;
      setHeatmapQuizSubmitted(true);
      setSelectedHeatmapAnswer(answerId);
      setHeatmapQuizResult(isCorrect);

      if (isCorrect) {
        globalThis.__sfx?.playSuccess?.();
        addEducationBonus();
        setHeatmapQuizFeedback(
          "🎉 Tak! Mapa pokazuje ważne miejsca obrazu. +25 XP",
        );
      } else {
        globalThis.__sfx?.playError?.();
        setHeatmapQuizFeedback(
          "✨ Blisko! Mapa pokazuje miejsca ważne dla decyzji AI.",
        );
      }

      clearHeatmapQuizTimeout();
      const generation = flowGenerationRef.current;
      void speak(
        isCorrect ? "Świetna odpowiedź." : "Dobra próba.",
        "heatmap-answer",
        { replace: true },
      );
      heatmapQuizTimeoutRef.current = setTimeout(() => {
        if (generation !== flowGenerationRef.current) return;
        heatmapQuizResolverRef.current?.();
        heatmapQuizResolverRef.current = null;
        heatmapQuizTimeoutRef.current = null;
      }, HEATMAP_QUIZ_FEEDBACK_MS);
    },
    [addEducationBonus, clearHeatmapQuizTimeout],
  );

  const submitLeaderboardEntry = useCallback(
    async (artifact: ArtifactCard, imageData: string, authorName: string) => {
      if (
        leaderboardSubmittedRef.current ||
        leaderboardRequestInFlightRef.current
      )
        return;
      leaderboardRequestInFlightRef.current = true;
      const generation = flowGenerationRef.current;

      try {
        const totalXp = getTotalXp(artifact, bonusXpRef.current);
        const leaderboardResponse = await fetch("/api/leaderboard/add", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            artifact_name: artifact.name || "Tajemniczy Artefakt",
            rarity: artifact.rarity || "Zwykły",
            power: artifact.power || 10,
            xp: totalXp,
            description: artifact.description || "Brak opisu",
            author: authorName,
            raw_image_base64: imageData,
          }),
        });

        if (leaderboardResponse.ok) {
          const leaderboardData =
            (await leaderboardResponse.json()) as LeaderboardAddResponse;
          if (generation !== flowGenerationRef.current) return;
          leaderboardSubmittedRef.current = true;
          const savedEntryId =
            leaderboardData.entry_id ?? leaderboardData.entry?.id ?? null;
          if (savedEntryId != null && typeof sessionStorage !== "undefined") {
            sessionStorage.setItem("highlightedEntryId", String(savedEntryId));
          }
          setLeaderboardPosition(getLeaderboardPosition(leaderboardData));
        }
      } catch (dbError) {
        console.error("Błąd zapisu rankingu:", dbError);
      } finally {
        if (generation === flowGenerationRef.current)
          leaderboardRequestInFlightRef.current = false;
      }
    },
    [],
  );

  useEffect(() => {
    const fetchServerStatus = async () => {
      try {
        const response = await fetch("/api/status");
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const jsonRes = await response.json();
        setServerStatus(jsonRes.status);
        setServerOk(true);
      } catch {
        setServerStatus("Brak połączenia z serwerem");
        setServerOk(false);
      }
    };
    fetchServerStatus();
  }, []);

  // Countdown timer for card result - automatically resets to initial start screen when finished
  useEffect(() => {
    if (processStage === "card_result") {
      const totalSeconds = Math.floor(scanStageDurationsMs.cardReveal / 1000);
      const startTimer = setTimeout(() => {
        setCardCountdown(totalSeconds);
      }, 0);
      const interval = setInterval(() => {
        setCardCountdown((prev) => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            resetScannerFlowRef.current();
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      return () => {
        clearTimeout(startTimer);
        clearInterval(interval);
      };
    } else {
      const resetTimer = setTimeout(() => {
        setCardCountdown(null);
      }, 0);
      return () => clearTimeout(resetTimer);
    }
  }, [processStage]);

  useEffect(() => {
    if (!hasStarted) return;

    let cancelled = false;

    const attachStream = async (stream: MediaStream) => {
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      try {
        await video.play();
      } catch {
        /* ignore camera playback failure */
      }
    };

    const startCamera = async () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        await attachStream(stream);
        if (!cancelled && !isScanningRef.current && !capturedImageRef.current) {
          setProcessStage("waiting");
          setStageDetail(stageMessages.waiting);
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Nie udało się uruchomić kamery:", error);
        setProcessStage("error");
        setStageDetail(
          "Nie udało się uruchomić kamery. Sprawdź uprawnienia przeglądarki.",
        );
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
    };
  }, [hasStarted]);

  const handleModelChange = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => {
      const model = yoloModels.find(
        (option) => option.id === event.target.value,
      );
      if (!model) return;
      selectedModelRef.current = model.id;
      setSelectedModel(model.id);
    },
    [],
  );
  useEffect(() => {
    hasStartedRef.current = hasStarted;
    if (!hasStarted && typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("highlightedEntryId");
    }
  }, [hasStarted]);
  useEffect(() => {
    capturedImageRef.current = capturedImage;
  }, [capturedImage]);
  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  useEffect(() => {
    // Motion and camera preparation share one context. A photo and its prediction share another.
    const scope =
      processStage === "waiting" ||
      (processStage === "object_detected" && !capturedImage)
        ? "camera"
        : processStage === "object_detected"
          ? "prediction"
          : processStage;
    speech.enterStage(scope);
    if (scope === "idle" || scope === "camera") return;
    let line = ttsLines[processStage];
    if (processStage === "object_detected" && capturedImage) {
      line = ttsLines.prediction;
    }
    if (processStage === "yolo_result" && result) {
      const label = result.detections?.[0]?.label;
      const feedback =
        predictionResult === "correct"
          ? "Brawo! Świetny typ. "
          : predictionResult === "incorrect"
            ? "Dobra próba. Sprawdźmy wynik. "
            : "Sprawdźmy wynik. ";
      line =
        label && label !== "Nieznany artefakt"
          ? `${feedback}Sztuczna inteligencja rozpoznała: ${translateDetectionLabel(label)}. Jak myślisz, czy skaner zawsze ma rację?`
          : "Model nie jest pewien, co znajduje się na zdjęciu. To też może się zdarzyć. Czy model zawsze ma rację?";
    }
    if (processStage === "gradcam_result" && !result?.explanation_image) {
      line =
        "Tym razem mapa ciepła nie jest dostępna. Za chwilę przejdziemy dalej.";
    }
    if (isStageActive === false) {
      const transitionLines: Partial<Record<ScanStage, string>> = {
        scanning: ttsLines.scanning,
        gradcam_result: "Mamy wynik. Teraz sprawdźmy mapę ciepła.",
        activation_grid: result?.explanation_image
          ? "Świetnie! Znalazłeś ważne cechy obrazu. Zobaczmy teraz, jak informacja wędruje dalej przez sieć."
          : "Zobaczmy teraz, jak informacja wędruje przez kolejne warstwy sieci.",
        gemini_result:
          "Analiza prawie zakończona. Został jeszcze jeden krok. Odróżnij fakt od fantazji.",
      };
      line =
        transitionLines[processStage] ??
        (processStage === "yolo_result" ? "" : line);
    }
    // Scanning has one continuous introduction, not a second one after the animation.
    const id =
      isStageActive === false && processStage !== "scanning"
        ? "transition"
        : "main";
    if (line)
      void speak(line, id, {
        pauseAfterMs: isStageActive === false ? 1100 : undefined,
      });
  }, [processStage, result, predictionResult, capturedImage, isStageActive]);

  useEffect(
    () => () => {
      flowGenerationRef.current += 1;
      scanAbortRef.current?.abort();
      if (heatmapQuizTimeoutRef.current)
        clearTimeout(heatmapQuizTimeoutRef.current);
      predictionResolverRef.current?.("");
      heatmapQuizResolverRef.current?.();
      challengeResolverRef.current?.(false);
      speech.reset();
    },
    [],
  );

  useEffect(() => {
    if (leaderboardPosition !== null) {
      void speak(
        "Brawo! Misja zakończona. Możesz sprawdzić ranking albo rozpocząć kolejną misję.",
        "mission-complete",
        { replace: true },
      );
    }
  }, [leaderboardPosition]);

  const startMission = () => {
    globalThis.__sfx?.playMagic?.();
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("highlightedEntryId");
    }
    resetEducationState();
    speech.enterStage("camera");
    void speak(
      "Witaj, młody odkrywco! Misja rozpoczęta. Przygotuj przedmiot do skanowania.",
      "mission-start",
      { immediate: true, pauseAfterMs: 1100 },
    );
    setProcessStage("waiting");
    setHasStarted(true);
    setStageDetail(stageMessages.waiting);
  };

  const resetScannerFlow = useCallback(() => {
    globalThis.__sfx?.playClick?.();
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("highlightedEntryId");
    }
    resetEducationState();
    speech.enterStage("idle");
    setLeaderboardPosition(null);
    setCardCountdown(null);
    setCapturedImage(null);
    setResult(null);
    setImageMetrics({ scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 });
    setProcessStage("idle");
    setStageDetail(stageMessages.idle);
    setHasStarted(false);

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    capturedImageRef.current = null;
    resultRef.current = null;
    hasMovedRef.current = false;
    countdownStartRef.current = null;
    previousFrameRef.current = null;
    isPausedRef.current = false;
    isScanningRef.current = false;
  }, [resetEducationState]);
  useEffect(() => {
    resetScannerFlowRef.current = resetScannerFlow;
  }, [resetScannerFlow]);

  const capturePhoto = useCallback((isAuto: boolean = false): string | null => {
    if (isScanningRef.current) return null;
    const auto = isAuto === true;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (
      !video ||
      !canvas ||
      video.readyState < 2 ||
      !video.videoWidth ||
      !video.videoHeight
    )
      return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const imageData = canvas.toDataURL("image/jpeg");
    capturedImageRef.current = imageData;
    setCapturedImage(imageData);
    isPausedRef.current = true;
    setResult(null);
    setProcessStage("object_detected");
    if (auto) {
      setStageDetail(
        "Poczekaj na analizę... Sztuczna Inteligencja właśnie bada Twój artefakt!",
      );
    } else {
      setStageDetail("Obiekt został zeskanowany!");
    }
    return imageData;
  }, []);

  const handleScan = useCallback(
    async (imageDataRaw?: string) => {
      const targetImage = imageDataRaw || capturedImage;
      if (!targetImage) {
        alert("Najpierw zrób zdjęcie skarbu");
        return;
      }

      if (isScanningRef.current) return;
      isScanningRef.current = true;
      const generation = flowGenerationRef.current;
      const modelName = selectedModelRef.current;
      const controller = new AbortController();
      scanAbortRef.current = controller;
      let pendingMessageTimeout: ReturnType<typeof setTimeout> | undefined;
      const assertCurrent = () => {
        if (generation !== flowGenerationRef.current)
          throw new DOMException("Scan reset", "AbortError");
      };

      const transition = async (
        stage: ScanStage,
        detail: string,
        durationMs: number,
        withComparison = false,
      ) => {
        assertCurrent();
        setIsStageActive(false);
        setProcessStage(stage);
        setStageDetail(detail);
        bumpStageTransition(stage);
        await wait(3200, controller.signal);
        assertCurrent();
        setIsStageActive(true);
        if (
          stage === "activation_grid" ||
          stage === "gemini_result" ||
          stage === "yolo_result"
        ) {
          await waitForScienceChallenge(stage);
        } else if (stage === "gradcam_result" && withComparison) {
          await waitForScienceChallenge(stage);
        } else {
          await wait(durationMs, controller.signal);
        }
      };

      try {
        assertCurrent();
        const submittedPrediction = await waitForPredictionAnswer();
        assertCurrent();

        setIsStageActive(false);
        setProcessStage("scanning");
        bumpStageTransition("scanning");
        setStageDetail(
          "Rozpoczęliśmy analizę. Wybrany przez ciebie model skanera sprawdza zdjęcie.",
        );

        const blob = await fetch(targetImage, {
          signal: controller.signal,
        }).then((res) => res.blob());
        assertCurrent();
        const formData = new FormData();
        formData.append("file", blob, "capture.jpg");
        if (submittedPrediction) {
          formData.append("user_guess", submittedPrediction);
        }

        const apiPromise = fetch(`/api/detect?model_name=${modelName}`, {
          method: "POST",
          body: formData,
          signal: controller.signal,
        })
          .then(async (res) => {
            if (!res.ok)
              throw new Error(
                `Analiza zdjęcia zakończyła się błędem HTTP ${res.status}.`,
              );
            const data = (await res.json()) as ScanResult;
            if (!data || !Array.isArray(data.detections))
              throw new Error("Odpowiedź skanera nie zawiera listy detekcji.");
            return data;
          })
          .finally(() => {
            clearTimeout(pendingMessageTimeout);
            if (generation === flowGenerationRef.current)
              speech.dismiss("analysis-wait");
          })
          .then(
            (data) => ({ data, error: null }),
            (error: unknown) => ({ data: null, error }),
          );

        pendingMessageTimeout = setTimeout(() => {
          if (
            generation === flowGenerationRef.current &&
            !controller.signal.aborted
          ) {
            setStageDetail(
              "Analiza nadal trwa. Możesz rozwiązać zadanie i spokojnie poczekać na wynik.",
            );
            void speak(
              "Jeszcze chwila. Trwa analiza zdjęcia i przygotowanie historii twojego artefaktu.",
              "analysis-wait",
            );
          }
        }, 12000);

        await wait(1200, controller.signal);
        assertCurrent();
        setIsStageActive(true);

        const [apiResult] = await Promise.all([
          apiPromise,
          waitForScienceChallenge("scanning"),
        ]);
        if (apiResult.error) throw apiResult.error;
        const data = apiResult.data;
        if (!data) throw new Error("Brak wyniku skanowania.");
        assertCurrent();
        setResult(data);
        scorePredictionAnswer(submittedPrediction, data);

        await transition(
          "yolo_result",
          "Jak Sztuczna Inteligencja rozpoznaje twoje znalezisko?",
          scanStageDurationsMs.yoloResult,
        );
        assertCurrent();
        await waitForHeatmapQuizAnswer();

        const gradcamDuration = data.explanation_image
          ? scanStageDurationsMs.gradcamResult
          : scanStageDurationsMs.gradcamSkip;
        await transition(
          "gradcam_result",
          data.explanation_image
            ? "Czym jest mapa ciepła? 🔥"
            : "Skaner nie mógł utworzyć mapy ciepła..",
          gradcamDuration,
          Boolean(data.explanation_image),
        );

        await transition(
          "activation_grid",
          "Jak Sztuczna Inteligencja myśli? 💡",
          scanStageDurationsMs.activationGrid,
        );
        await transition(
          "gemini_result",
          "Jak modele językowe generują tekst?",
          scanStageDurationsMs.geminiResult,
        );
        assertCurrent();

        if (data.artifact?.error) {
          setProcessStage("error");
          setStageDetail(`Ups! ${data.artifact.error}`);
          return;
        }

        if (data.artifact) {
          assertCurrent();
          setProcessStage("card_result");
          bumpStageTransition("card_result");
          setStageDetail(stageMessages.card_result);

          // Scaled confetti by rarity
          const rarityLower = (data.artifact.rarity || "").toLowerCase();
          const isLegendary =
            rarityLower.includes("legend") || rarityLower.includes("mitycz");
          const isEpic =
            rarityLower.includes("epi") || rarityLower.includes("bardzo rzadk");
          const isRare = rarityLower.includes("rzadk");

          if (isLegendary) {
            // Legendary: massive multi-burst
            confetti({
              particleCount: 200,
              spread: 120,
              origin: { y: 0.5 },
              colors: ["#ffd700", "#ff8c00", "#ffea00"],
            });
            setTimeout(
              () =>
                confetti({
                  particleCount: 150,
                  angle: 60,
                  spread: 80,
                  origin: { x: 0, y: 0.6 },
                  colors: ["#ffd700", "#ff8c00"],
                }),
              300,
            );
            setTimeout(
              () =>
                confetti({
                  particleCount: 150,
                  angle: 120,
                  spread: 80,
                  origin: { x: 1, y: 0.6 },
                  colors: ["#ffd700", "#ff8c00"],
                }),
              600,
            );
          } else if (isEpic) {
            confetti({
              particleCount: 180,
              spread: 90,
              origin: { y: 0.6 },
              colors: ["#a855f7", "#7c3aed", "#ffd700", "#ff0080"],
            });
            setTimeout(
              () =>
                confetti({
                  particleCount: 100,
                  spread: 100,
                  origin: { y: 0.5 },
                  colors: ["#a855f7", "#ffd700"],
                }),
              400,
            );
          } else if (isRare) {
            confetti({
              particleCount: 120,
              spread: 80,
              origin: { y: 0.6 },
              colors: ["#3b82f6", "#60a5fa", "#00ffff", "#ffd700"],
            });
          } else {
            confetti({
              particleCount: 80,
              spread: 60,
              origin: { y: 0.6 },
              colors: ["#ffd700", "#ff8c00", "#ff0080", "#00ff00", "#00ffff"],
            });
          }
          await wait(scanStageDurationsMs.cardReveal, controller.signal);

          assertCurrent();
          await submitLeaderboardEntry(
            data.artifact,
            targetImage,
            authorRef.current,
          );
        }
      } catch (error) {
        if (generation !== flowGenerationRef.current) return;
        console.error("Błąd podczas skanowania:", error);
        setProcessStage("error");
        setStageDetail(
          error instanceof Error
            ? `Nie udało się ukończyć analizy: ${error.message}`
            : "Nie udało się ukończyć analizy zdjęcia.",
        );
      } finally {
        clearTimeout(pendingMessageTimeout);
        if (scanAbortRef.current === controller) scanAbortRef.current = null;
        if (generation === flowGenerationRef.current)
          isScanningRef.current = false;
      }
    },
    [
      capturedImage,
      bumpStageTransition,
      waitForPredictionAnswer,
      scorePredictionAnswer,
      waitForHeatmapQuizAnswer,
      submitLeaderboardEntry,
      waitForScienceChallenge,
    ],
  );

  const navigate = useNavigate();

  const submitToLeaderboard = async () => {
    if (!result?.artifact || !capturedImage) return;
    await submitLeaderboardEntry(result.artifact, capturedImage, author);
  };

  const handleCardRankingNavigation = async (
    e: MouseEvent<HTMLAnchorElement>,
  ) => {
    if (
      showCardResult &&
      !leaderboardSubmittedRef.current &&
      result?.artifact &&
      capturedImage
    ) {
      e.preventDefault();
      await submitLeaderboardEntry(result.artifact, capturedImage, author);
      navigate("/leaderboard?from=scan");
    }
  };

  const handleAuthorChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAuthor(e.target.value);
    authorRef.current = e.target.value;
  };

  // Reset scroll to top on every stage change
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    const page = document.querySelector(".scanner-page") as HTMLElement | null;
    if (page) page.scrollTop = 0;
    const main = document.querySelector("main") as HTMLElement | null;
    if (main) main.scrollTop = 0;
  }, [processStage, screenMode]);
  useEffect(() => {
    capturePhotoRef.current = capturePhoto;
  }, [capturePhoto]);
  useEffect(() => {
    handleScanRef.current = handleScan;
  }, [handleScan]);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !capturedImage) return;

    const updateMetrics = () => {
      const scale = Math.min(
        image.naturalWidth ? image.clientWidth / image.naturalWidth : 1,
        image.naturalHeight ? image.clientHeight / image.naturalHeight : 1,
      );
      const offsetX = (image.clientWidth - image.naturalWidth * scale) / 2;
      const offsetY = (image.clientHeight - image.naturalHeight * scale) / 2;
      setImageMetrics({
        scaleX: scale,
        scaleY: scale,
        offsetX,
        offsetY,
      });
    };

    updateMetrics();
    const resizeObserver = new ResizeObserver(updateMetrics);
    resizeObserver.observe(image);
    return () => resizeObserver.disconnect();
  }, [capturedImage, screenMode]);

  useEffect(() => {
    const motionCanvas = document.createElement("canvas");
    motionCanvas.width = 160;
    motionCanvas.height = 120;
    const ctx = motionCanvas.getContext("2d");
    let animationId: number;
    let motionTimeout: ReturnType<typeof setTimeout>;
    let disposed = false;

    const checkMotion = () => {
      if (disposed) return;
      const video = videoRef.current;
      if (
        !hasStartedRef.current ||
        !video ||
        video.readyState !== 4 ||
        isPausedRef.current ||
        isScanningRef.current
      ) {
        motionTimeout = setTimeout(() => {
          animationId = requestAnimationFrame(checkMotion);
        }, 100);
        return;
      }

      if (ctx) {
        ctx.drawImage(video, 0, 0, 160, 120);
        const frameData = ctx.getImageData(0, 0, 160, 120).data;

        if (previousFrameRef.current) {
          let diffPixels = 0;
          for (let i = 0; i < frameData.length; i += 4) {
            const r = Math.abs(frameData[i] - previousFrameRef.current[i]);
            const g = Math.abs(
              frameData[i + 1] - previousFrameRef.current[i + 1],
            );
            const b = Math.abs(
              frameData[i + 2] - previousFrameRef.current[i + 2],
            );
            if ((r + g + b) / 3 > 30) diffPixels++;
          }

          if (diffPixels > 1000) {
            if (!hasMovedRef.current) {
              setCapturedImage(null);
              setResult(null);
            }
            hasMovedRef.current = true;
            countdownStartRef.current = null;
            setProcessStage("object_detected");
          } else if (hasMovedRef.current) {
            if (countdownStartRef.current === null)
              countdownStartRef.current = Date.now();
            const elapsed = Date.now() - countdownStartRef.current;
            const remaining = Math.ceil((5000 - elapsed) / 1000);

            if (remaining > 0) {
              setProcessStage("object_detected");
              setStageDetail(
                `Nie dotykaj znaleziska — zdjęcie za ${remaining}s ⏳`,
              );
            } else {
              const newImageData = capturePhotoRef.current(true);
              if (newImageData) {
                isPausedRef.current = true;
                void handleScanRef.current(newImageData);
              }
              hasMovedRef.current = false;
              countdownStartRef.current = null;
            }
          } else if (!capturedImageRef.current && !resultRef.current) {
            setProcessStage("waiting");
            setStageDetail(
              "Sztuczna inteligencja sama wykryje przedmiot położony na skanerze!",
            );
          }
        }
        previousFrameRef.current = new Uint8ClampedArray(frameData);
      }
      motionTimeout = setTimeout(() => {
        animationId = requestAnimationFrame(checkMotion);
      }, 100);
    };

    checkMotion();
    return () => {
      disposed = true;
      clearTimeout(motionTimeout);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <main className="cosmic-shell">
      <div className="stars-layer" aria-hidden="true" />
      <canvas ref={canvasRef} className="hidden" />

      {hasStarted && (
        <StageFlashBanner
          stage={processStage}
          flashKey={stageFlashKey}
          isTransitioning={!isStageActive}
        />
      )}

      <header className="global-header">
        <div className="global-header-brand">
          <img
            src={usLogo}
            alt="Logo Uniwersytetu Śląskiego"
            className="header-logo"
          />
          <h2>UNIWERSYTET ŚLĄSKI 2026 - PROJEKT SKANER AI</h2>
        </div>
        <div className="header-actions">
          <AuthorsNotice />
          <Link to="/leaderboard" className="header-nav-pill">
            🏆 Ranking Odkrywców
          </Link>
        </div>
      </header>

      {!hasStarted ? (
        <section className="cosmic-stage start-stage">
          <div className="start-orbit-clip" aria-hidden="true">
            <div className="start-solar-system">
              <div className="solar-orbit solar-orbit--one">
                <span className="solar-planet solar-planet--star" />
              </div>
              <div className="solar-orbit solar-orbit--two">
                <span className="solar-planet solar-planet--pink" />
              </div>
              <div className="solar-orbit solar-orbit--three">
                <span className="solar-planet solar-planet--moon" />
              </div>
            </div>
          </div>
          <div className="start-content glass-panel">
            <HeroHighFive />
            <div className="start-introduction">
              <p className="cosmic-kicker">Skaner AI · Festiwal Nauki</p>
              <h1>Kosmiczna misja małych odkrywców</h1>
              <p className="stage-copy">{stageCopy.start}</p>
              <div className="mission-preview" aria-label="Plan misji">
                <span>01 · Zrób obserwację</span>
                <span>02 · Poznaj AI</span>
                <span>03 · Odkryj artefakt</span>
              </div>
              <div className="start-actions">
                <button
                  type="button"
                  onClick={startMission}
                  className="primary-button giant-button"
                >
                  Start misji
                </button>
                <Link
                  to="/leaderboard"
                  className="leaderboard-cta-button giant-button"
                >
                  🏆 Zobacz Ranking
                </Link>
                <span className={`server-pill ${serverOk ? "" : "is-error"}`}>
                  {serverStatus}
                </span>
              </div>
            </div>
            <ExplorerCorner />
          </div>
        </section>
      ) : (
        <section className={`cosmic-stage mission-stage ${screenMode}-stage`}>
          {missionStepIndex >= 0 && (
            <nav className="mission-rail" aria-label="Etapy misji">
              {missionSteps.map((step, index) => (
                <div
                  key={step.label}
                  aria-current={index === missionStepIndex ? "step" : undefined}
                  className={`mission-dot ${index === missionStepIndex ? "is-active" : ""} ${
                    index < missionStepIndex ? "is-done" : ""
                  }`}
                >
                  <span className="mission-dot-emoji" aria-hidden="true">
                    {step.emoji}
                  </span>
                  <p className="mission-dot-label">{step.label}</p>
                  <p className="mission-dot-hint">{step.hint}</p>
                </div>
              ))}
            </nav>
          )}

          <div className="stage-grid">
            <div ref={presentationRef} tabIndex={-1} className="stage-panel glass-panel">
              {screenMode === "card" && (
                <div className="mascot-success">
                  <Mascot mood="celebrating" />
                  <p>
                    Misja zakończona!<small>Świetna robota, odkrywco.</small>
                  </p>
                </div>
              )}
              {screenMode !== "card" && (
                <>
                  {(processStage !== "scanning" || scanView === "intro") && (
                    <>
                  {missionStepIndex >= 0 && (
                    <p className="cosmic-kicker">
                      Etap {missionStepIndex + 1} ·{" "}
                      {missionSteps[Math.max(0, missionStepIndex)]?.emoji}{" "}
                      {missionSteps[Math.max(0, missionStepIndex)]?.label}
                    </p>
                  )}
                  {missionStepIndex === -1 && processStage !== "idle" && (
                    <p className="cosmic-kicker">
                      Etap 0 · 👁️ Oczekuję na przedmiot
                    </p>
                  )}
                  <h1 key={titlePopKey} className="is-transitioning">
                    {stageMessages[processStage]}
                  </h1>
                  {processStage !== "idle" && (
                    <p className="stage-copy">
                      {stageSubtitle[processStage] || stageCopy[screenMode]}
                    </p>
                  )}

                  {processStage !== "idle" && showStageIntroduction && (
                    <UnifiedTip
                      stage={processStage}
                      detail={stageDetail}
                      hasCapturedImage={!!capturedImage}
                    />
                  )}
                  {showStageIntroduction && <ScienceIllustration stage={processStage} compact />}
                    </>
                  )}

                  {processStage === "scanning" && (
                    <div hidden={scanView !== "map"} className="feature-map-panel is-in-panel">
                      <p className="feature-map-label">Mapa Cech</p>
                      <div className="feature-map-wrapper">
                        <canvas
                          ref={featureMapCanvasRef}
                          className="feature-map-canvas"
                        />
                        <div className="feature-map-matrix">
                          {FEATURE_MAP_MATRIX_VALUES.map((val, i) => (
                            <span
                              key={i}
                              style={{
                                animationDelay: `${val * 2}s`,
                                opacity: 0.2 + val * 0.8,
                              }}
                            >
                              {val.toFixed(2)}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {processStage === "scanning" && (
                    <div className="presentation-actions">
                      <button type="button" className="primary-button" onClick={() => {
                        setMapWasOpened(true);
                        setScanView(scanView === "intro" ? "map" : "intro");
                      }}>
                        {scanView === "intro" ? "Dalej — zobacz pełną mapę cech" : "Wróć do opisu skanowania"}
                      </button>
                    </div>
                  )}
                  {isEducationStage && showStageIntroduction && (
                    <div className="presentation-actions">
                      <button type="button" className="primary-button" onClick={() => setEducationViewForStage(processStage)}>
                        Dalej — pytanie
                      </button>
                    </div>
                  )}
                </>
              )}

              {screenMode === "prepare" && (
                <div className="scanner-controls">
                  <label>
                    Model Skanera
                    <select
                      value={selectedModel}
                      onChange={handleModelChange}
                      disabled={processStage === "scanning"}
                    >
                      {yoloModels.map((model) => (
                        <option key={model.id} value={model.id}>{model.displayName}</option>
                      ))}
                    </select>
                  </label>
                  <div className="inline-flex flex-col gap-4">
                    <label>Akcja ręczna</label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => capturePhoto(false)}
                        disabled={processStage === "scanning"}
                        className="secondary-button"
                      >
                        Zrób zdjęcie
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleScan()}
                        disabled={processStage === "scanning"}
                        className="primary-button"
                      >
                        Uruchom Skaner AI
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {screenMode === "analysis" && (
                <div className="analysis-stack">
                  {processStage === "prediction" && !showStageIntroduction && (
                    <form
                      className="education-interaction-card"
                      onSubmit={handlePredictionSubmit}
                    >
                      <div className="education-orbit-icon" aria-hidden="true">
                        🤖
                      </div>
                      <label htmlFor="prediction-input">
                        Jak myślisz, co widzi sztuczna inteligencja?
                      </label>
                      <p className="prediction-quick-hint">
                        Wybierz jeden z popularnych obiektów lub wpisz własny:
                      </p>
                      <div
                        className="prediction-quick-options"
                        role="group"
                        aria-label="Szybki wybór obiektu"
                      >
                        {PREDICTION_SUGGESTIONS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={`prediction-chip ${predictionInput.toLowerCase() === item.id ? "is-selected" : ""}`}
                            disabled={predictionSubmitted}
                            onClick={() => {
                              setPredictionInput(item.id);
                              if (!predictionSubmittedRef.current) {
                                predictionSubmittedRef.current = true;
                                setPredictionSubmitted(true);
                                setPredictionAnswer(item.id);
                                const resolve = predictionResolverRef.current;
                                predictionResolverRef.current = null;
                                resolve?.(item.id);
                              }
                            }}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                      <input
                        id="prediction-input"
                        value={predictionInput}
                        onChange={(event) =>
                          setPredictionInput(event.target.value)
                        }
                        placeholder="lub wpisz ręcznie np. myszka, telefon, pilot..."
                        disabled={predictionSubmitted}
                        autoComplete="off"
                      />
                      <button
                        type="submit"
                        className="primary-button giant-button"
                        disabled={!canSubmitPrediction}
                      >
                        Sprawdźmy! 🚀
                      </button>
                    </form>
                  )}

                  {showYoloBoxes && (
                    <div className="result-card is-visible">
                      <p className="result-kicker">🎯 Rozpoznane Artefakty</p>
                      <ul className="detection-list">
                        {result?.detections?.map((det, index) => (
                          <li key={`${det.label}-${index}`}>
                            {translateDetectionLabel(det.label)}{" "}
                            <span>{Math.round(det.confidence * 100)}%</span>
                          </li>
                        ))}
                      </ul>
                      {showYoloFeedback && (
                        <div
                          className={`quiz-feedback ${predictionResult === "correct" ? "is-correct" : ""}`}
                        >
                          {predictionAnswer && (
                            <span>Twój typ: {predictionAnswer}</span>
                          )}
                          <strong>{predictionFeedback}</strong>
                        </div>
                      )}
                    </div>
                  )}

                  {showYoloFeedback && !showYoloBoxes && (
                    <div className="result-card is-visible">
                      <p className="result-kicker">🎯 Rozpoznane Artefakty</p>
                      <div className="quiz-feedback">
                        {predictionAnswer && (
                          <span>Twój typ: {predictionAnswer}</span>
                        )}
                        <strong>{predictionFeedback}</strong>
                      </div>
                    </div>
                  )}

                  {processStage === "heatmap_quiz" && !showStageIntroduction && (
                    <div className="education-interaction-card heatmap-quiz-card">
                      {!heatmapQuizSubmitted && (
                        <>
                      <div className="education-orbit-icon" aria-hidden="true">
                        🔥
                      </div>
                      <div
                        className="heatmap-quiz-options"
                        role="group"
                        aria-label="Pytanie o mapę cieplną AI"
                      >
                        {shuffledHeatmapOptions.map((option) => {
                          const isSelected =
                            selectedHeatmapAnswer === option.id;
                          const isCorrectAnswer =
                            option.id === "important-areas";
                          const optionClass = [
                            "heatmap-quiz-option",
                            isSelected ? "is-selected" : "",
                            heatmapQuizSubmitted && isCorrectAnswer
                              ? "is-correct"
                              : "",
                            isSelected && heatmapQuizResult === false
                              ? "is-wrong"
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" ");

                          return (
                            <button
                              key={option.id}
                              type="button"
                              className={optionClass}
                              onClick={() => handleHeatmapQuizAnswer(option.id)}
                              disabled={heatmapQuizSubmitted}
                              aria-pressed={isSelected}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                        </>
                      )}
                      {heatmapQuizFeedback && (
                        <p
                          className={`quiz-feedback ${heatmapQuizResult ? "is-correct" : ""}`}
                        >
                          <strong>{heatmapQuizFeedback}</strong>
                        </p>
                      )}
                    </div>
                  )}

                </div>
              )}

              {screenMode === "card" && showCardResult && (
                <article
                  className={`storybook-card ${getCardRarityClass(result?.artifact?.rarity)}`}
                >
                  {cardView === "details" && (
                    <>
                  <p className="storybook-kicker">Misja zakończona 🏆</p>
                  <h2>{result?.artifact?.name}</h2>
                  <p className="storybook-rarity">
                    Klasa: {result?.artifact?.rarity}
                  </p>

                  <div className="storybook-details">
                    <p className="storybook-detail-label">Magiczna moc</p>
                    <p>{result?.artifact?.power}</p>
                    <p className="storybook-detail-label">Opis</p>
                    <p className="storybook-description">
                      {result?.artifact?.description}
                    </p>
                  </div>

                  <div className="storybook-xp-chip">+{cardBaseXp} XP</div>
                      <div className="presentation-actions">
                        <button type="button" className="primary-button" onClick={() => setCardView("save")}>
                          Dalej — zapisz odkrycie
                        </button>
                      </div>
                    </>
                  )}

                  {cardView === "save" && (
                    <>
                      <div className="presentation-actions">
                        <button type="button" className="secondary-button" onClick={() => setCardView("details")}>
                          Wróć do Karty Odkrywcy
                        </button>
                      </div>
                  {leaderboardPosition === null ? (
                    <div
                      className="author-input-section storybook-card rarity-legendary"
                      style={{ marginTop: "24px", padding: "16px" }}
                    >
                      <p className="storybook-kicker">🏆 Nagroda Odkrywcy!</p>
                      <label
                        style={{
                          display: "block",
                          marginBottom: "8px",
                          color: "var(--moon)",
                          fontWeight: "bold",
                        }}
                      >
                        Zapisz swoje znalezisko w dzienniku pokładowym i wejdź
                        do rankingu!
                      </label>
                      <div
                        className="xp-summary"
                        aria-label="Podsumowanie punktów XP"
                      >
                        <span>Karta: +{cardBaseXp} XP</span>
                        <span>Bonus: +{bonusXp} XP</span>
                        <strong>Razem: +{cardTotalXp} XP</strong>
                      </div>
                      <div className="nickname-generator-row">
                        <button
                          type="button"
                          className="nickname-random-btn"
                          onClick={() => {
                            const randomNick =
                              SCIENTIFIC_NICKNAMES[
                                Math.floor(
                                  Math.random() * SCIENTIFIC_NICKNAMES.length,
                                )
                              ];
                            setAuthor(randomNick);
                            authorRef.current = randomNick;
                          }}
                        >
                          🎲 Losuj ksywkę badacza
                        </button>
                        <div className="nickname-quick-presets">
                          {[
                            "🚀 Odkrywca ŚFN",
                            "🧠 Badacz AI",
                            "🔬 Młody Naukowiec",
                          ].map((nick) => (
                            <button
                              key={nick}
                              type="button"
                              className="nickname-chip"
                              onClick={() => {
                                setAuthor(nick);
                                authorRef.current = nick;
                              }}
                            >
                              {nick}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        value={author}
                        onChange={handleAuthorChange}
                        placeholder="lub wpisz swój pseudonim..."
                        style={{
                          padding: "12px",
                          width: "100%",
                          borderRadius: "8px",
                          border: "2px solid var(--gold)",
                          background: "var(--space-darker)",
                          color: "white",
                          fontSize: "1.1rem",
                          outline: "none",
                          boxShadow: "0 0 15px rgba(255, 215, 0, 0.2)",
                        }}
                      />
                      <button
                        onClick={submitToLeaderboard}
                        className="primary-button"
                        style={{
                          marginTop: "16px",
                          width: "100%",
                          background:
                            "linear-gradient(90deg, #ffd700, #ff8c00)",
                        }}
                      >
                        🚀 Potwierdź wpis do Dziennika i wejdź do Rankingu
                      </button>
                      <div className="card-bottom-actions">
                        <button
                          onClick={resetScannerFlow}
                          className="secondary-button"
                        >
                          Pomiń i skanuj dalej
                        </button>
                        <Link
                          to="/leaderboard?from=scan"
                          onClick={handleCardRankingNavigation}
                          className="leaderboard-cta-button"
                        >
                          🏆 Zobacz Ranking
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="storybook-ranking storybook-card rarity-epic"
                      style={{ marginTop: "24px" }}
                    >
                      <p className="storybook-kicker">🌟 Kosmiczny Awans!</p>
                      <div
                        className="xp-summary"
                        aria-label="Podsumowanie punktów XP"
                      >
                        <span>Karta: +{cardBaseXp} XP</span>
                        <span>Bonus: +{bonusXp} XP</span>
                        <strong>Razem: +{cardTotalXp} XP</strong>
                      </div>
                      <p style={{ fontSize: "1.2rem", marginBottom: "8px" }}>
                        Wskakujesz na <strong>#{leaderboardPosition}</strong>{" "}
                        miejsce w rankingu kosmicznym!
                      </p>
                      <p className="ranking-next-prompt">
                        🧭 Twoje zdjęcie i karta są już na tablicy rekordów! Co
                        chcesz zrobić teraz?
                      </p>
                      <div className="ranking-complete-actions">
                        <Link
                          to="/leaderboard?from=scan"
                          className="leaderboard-cta-button giant-button"
                        >
                          🏆 Zobacz swój skarb w Rankingu!
                        </Link>
                        <button
                          onClick={resetScannerFlow}
                          className="primary-button giant-button"
                        >
                          🚀 Skanuj kolejny skarb!
                        </button>
                      </div>
                    </div>
                  )}
                    </>
                  )}

                  {cardCountdown !== null && (
                    <p className="card-countdown">
                      ⏱️ Następny skan za {Math.floor(cardCountdown / 60)}:
                      {String(cardCountdown % 60).padStart(2, "0")}
                    </p>
                  )}
                </article>
              )}

              {screenMode === "card" && !showCardResult && (
                <article className="storybook-card rarity-common">
                  <p className="storybook-kicker">Skan Zakończony 🕵️</p>
                  <h2>Pusty Obszar</h2>
                  <p className="storybook-rarity">Klasa: Zwykły</p>

                  <div className="storybook-details">
                    <p className="storybook-detail-label">Opowieść</p>
                    <p className="storybook-description">
                      Mózg maszyny niczego tu nie rozpoznał. Spróbuj położyć
                      obiekt wyraźniej na środku lub popraw oświetlenie, by
                      pomóc AI dostrzec kształty!
                    </p>
                  </div>

                  <div
                    className="ranking-complete-actions"
                    style={{ marginTop: "24px" }}
                  >
                    <button
                      onClick={resetScannerFlow}
                      className="primary-button giant-button"
                    >
                      Spróbuj ponownie
                    </button>
                    <Link
                      to="/leaderboard"
                      className="leaderboard-cta-button giant-button"
                    >
                      🏆 Zobacz Ranking Odkrywców
                    </Link>
                  </div>
                </article>
              )}

              {screenMode === "error" && (
                <div className="error-card">
                  <h3>Misja przerwana</h3>
                  <p>{stageDetail}</p>
                </div>
              )}
            </div>

            <div
              className={`media-frame ${processStage === "scanning" ? "is-scanning" : ""} ${
                stageFlashKey > 0 ? "is-stage-change" : ""
              } ${showYoloBoxes ? "has-detections" : ""} ${showCardResult ? "is-card-preview" : ""}`}
            >
              {activeChallenge && (activeChallenge !== "scanning" || scanView === "map" || mapWasOpened) && (
                <ScienceChallenge
                  key={activeChallenge}
                  stage={activeChallenge}
                  scanResult={result}
                  imageUrl={capturedImage}
                  bonusXp={bonusXp}
                  onComplete={completeScienceChallenge}
                />
              )}
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`camera-feed ${showLiveCamera ? "" : "is-hidden"}`}
              />

              {showCapturedFrame && (
                <img
                  ref={imageRef}
                  src={capturedImage ?? ""}
                  alt="Zdjęcie skarbu w skanerze"
                  className="camera-feed captured-feed"
                />
              )}

              {processStage === "object_detected" && (
                <div className="scan-overlay" aria-hidden="true">
                  <div className="scan-grid" />
                  <div className="scan-line" />
                </div>
              )}

              {isCnnStage && capturedImage && (
                <CnnScannerOverlay
                  imageUrl={capturedImage}
                  outCanvasRef={featureMapCanvasRef}
                />
              )}

              {showGradcamHeatmap && (
                <div className="heatmap-overlay is-dedicated">
                  <p>🔥 Mapa ciepła Grad-CAM — tu AI patrzyło!</p>
                  <img
                    src={result?.explanation_image ?? ""}
                    alt="Heatmapa Grad-CAM"
                    className="gradcam-image"
                  />
                </div>
              )}

              {showActivationGrid && <ActivationGridOverlay />}

              {showGeminiOverlay && capturedImage && (
                <GeminiOverlay imageUrl={capturedImage} />
              )}

              {showYoloBoxes &&
                result?.detections?.map((det, index) => (
                  <div
                    key={`${det.label}-${index}`}
                    className="yolo-box"
                    style={{
                      left: det.x1 * imageMetrics.scaleX + imageMetrics.offsetX,
                      top: det.y1 * imageMetrics.scaleY + imageMetrics.offsetY,
                      width: (det.x2 - det.x1) * imageMetrics.scaleX,
                      height: (det.y2 - det.y1) * imageMetrics.scaleY,
                    }}
                  >
                    <div className="detection-label">
                      {translateDetectionLabel(det.label)}{" "}
                      {Math.round(det.confidence * 100)}%
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
