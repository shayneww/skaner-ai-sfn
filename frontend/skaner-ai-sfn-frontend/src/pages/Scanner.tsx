import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";

type ScanStage =
  | "idle"
  | "waiting"
  | "object_detected"
  | "scanning"
  | "yolo_result"
  | "gradcam_result"
  | "gemini_result"
  | "card_result"
  | "error";

type Detection = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  confidence: number;
};

type ArtifactCard = {
  name?: string;
  rarity?: string;
  power?: string;
  xp?: number;
  description?: string;
  error?: string;
};

type ScanResult = {
  model?: string;
  detections?: Detection[];
  artifact?: ArtifactCard | null;
  explanation_image?: string | null;
};

type LeaderboardAddResponse = {
  position?: unknown;
  rank?: unknown;
  place?: unknown;
  entry?: {
    position?: unknown;
    rank?: unknown;
    place?: unknown;
  } | null;
};

type ScreenMode = "start" | "prepare" | "scanning" | "analysis" | "card" | "error";

const stageMessages: Record<ScanStage, string> = {
  idle: "Budzenie kosmicznego skanera...",
  waiting: "Przygotuj kosmiczne znalezisko",
  object_detected: "Nie ruszaj skarbu, zaraz wykonamy zdjęcie",
  scanning: "Skaner przechwytuje obraz",
  yolo_result: "Model AI szuka kształtów",
  gradcam_result: "Mapa cieplna / AI bada cechy skarbu",
  gemini_result: "Gemini tworzy kartę znaleziska",
  card_result: "Odkryto nowe kosmiczne znalezisko!",
  error: "Kosmiczny skaner potrzebuje pomocy",
};

const stageCopy: Record<ScreenMode, string> = {
  start:
    "Wyrusz w misję ŚFN. Po starcie połóż skarb w strefie skanera, a magiczna AI przygotuje kartę odkrywcy.",
  prepare:
    "Połóż skarb albo magiczny przedmiot w świecącym oknie. Autoskaner sam poczeka, aż obraz będzie spokojny.",
  scanning:
    "Zdjęcie trafiło do kosmicznego laboratorium. Skaner zatrzymuje kadr przed dalszą analizą.",
  analysis:
    "Sztuczna inteligencja bada magiczne cechy i rysuje świetlną mapę najważniejszych miejsc.",
  card:
    "Misja zakończona. Karta odkrywcy powstała z danych zwróconych przez backend.",
  error:
    "Sprawdź kamerę albo połączenie z backendem, potem spróbuj ponownie.",
};

const missionSteps = [
  "Start misji",
  "Połóż skarb",
  "Skanowanie",
  "Analiza AI",
  "Karta odkrywcy",
];

const scanStageDurationsMs = {
  imageCapture: 2000,
  shapeSearch: 2000,
  heatmapAnalysis: 5000,
  cardGeneration: 3000,
} as const;

const celebrationButtonDelayMs = 2500;

const celebrationConfetti = [
  { icon: "✦", top: "10%", left: "12%", color: "var(--moon)", size: "2rem", speed: "7s" },
  { icon: "★", top: "18%", left: "78%", color: "var(--star)", size: "2.2rem", speed: "8s" },
  { icon: "✶", top: "32%", left: "8%", color: "var(--pink)", size: "1.8rem", speed: "6s" },
  { icon: "🚀", top: "20%", left: "48%", color: "var(--star)", size: "2.4rem", speed: "9s" },
  { icon: "✦", top: "62%", left: "14%", color: "var(--green)", size: "2rem", speed: "7.5s" },
  { icon: "★", top: "70%", left: "82%", color: "var(--moon)", size: "1.9rem", speed: "6.8s" },
  { icon: "✶", top: "82%", left: "42%", color: "var(--pink)", size: "2.1rem", speed: "8.2s" },
] as const;

const delay = (ms: number) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

const waitForMinimumStage = async (stageStartedAt: number, minimumDurationMs: number) => {
  const remainingTime = minimumDurationMs - (performance.now() - stageStartedAt);
  if (remainingTime > 0) {
    await delay(remainingTime);
  }
};

const normalizeLeaderboardPosition = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.trunc(value);
  }

  if (typeof value === "string") {
    const parsedValue = Number.parseInt(value, 10);
    if (Number.isFinite(parsedValue) && parsedValue > 0) {
      return parsedValue;
    }
  }

  return null;
};

const getLeaderboardPosition = (payload: LeaderboardAddResponse) => {
  const candidates = [
    payload.position,
    payload.rank,
    payload.place,
    payload.entry?.position,
    payload.entry?.rank,
    payload.entry?.place,
  ];

  for (const candidate of candidates) {
    const position = normalizeLeaderboardPosition(candidate);
    if (position) return position;
  }

  return null;
};

const softenArtifactWords = (value?: string | number | null) =>
  String(value ?? "")
    .replace(/\bartefaktami\b/gi, "kosmicznymi znaleziskami")
    .replace(/\bartefaktach\b/gi, "kosmicznych znaleziskach")
    .replace(/\bartefaktów\b/gi, "kosmicznych znalezisk")
    .replace(/\bartefaktu\b/gi, "kosmicznego znaleziska")
    .replace(/\bartefaktem\b/gi, "kosmicznym znaleziskiem")
    .replace(/\bartefakty\b/gi, "kosmiczne znaleziska")
    .replace(/\bartefakt\b/gi, "kosmiczne znalezisko")
    .replace(/\bartifacts\b/gi, "kosmiczne znaleziska")
    .replace(/\bartifact\b/gi, "kosmiczne znalezisko");

const getScreenMode = (hasStarted: boolean, processStage: ScanStage): ScreenMode => {
  if (!hasStarted) return "start";
  if (processStage === "scanning") return "scanning";
  if (
    processStage === "yolo_result" ||
    processStage === "gradcam_result" ||
    processStage === "gemini_result"
  ) {
    return "analysis";
  }
  if (processStage === "card_result") return "card";
  if (processStage === "error") return "error";
  return "prepare";
};

const getMissionStepIndex = (screenMode: ScreenMode) => {
  if (screenMode === "start") return 0;
  if (screenMode === "prepare") return 1;
  if (screenMode === "scanning") return 2;
  if (screenMode === "analysis") return 3;
  if (screenMode === "card") return 4;
  return 1;
};

export default function Scanner() {
  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");
  const [hasStarted, setHasStarted] = useState(false);
  const [processStage, setProcessStage] = useState<ScanStage>("idle");
  const [stageDetail, setStageDetail] = useState(stageMessages.idle);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [imageMetrics, setImageMetrics] = useState({ scaleX: 1, scaleY: 1 });
  const [selectedModel, setSelectedModel] = useState("yolov8");
  const [author, setAuthor] = useState("Odkrywca");
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);
  const [showNextTreasureButton, setShowNextTreasureButton] = useState(false);
  const [leaderboardPosition, setLeaderboardPosition] = useState<number | null>(null);

  const selectedModelRef = useRef("yolov8");
  const authorRef = useRef("Odkrywca");
  const hasStartedRef = useRef(false);
  const capturedImageRef = useRef<string | null>(null);
  const resultRef = useRef<ScanResult | null>(null);
  const capturePhotoRef = useRef<() => string | null>(() => null);
  const handleScanRef = useRef<(imageDataRaw?: string) => Promise<void> | void>(() => undefined);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previousFrameRef = useRef<Uint8ClampedArray | null>(null);
  const hasMovedRef = useRef(false);
  const countdownStartRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);
  const isScanningRef = useRef(false);
  const celebrationButtonTimerRef = useRef<number | null>(null);

  const screenMode = getScreenMode(hasStarted, processStage);
  const missionStepIndex = getMissionStepIndex(screenMode);
  const showLiveCamera =
    !capturedImage &&
    (processStage === "idle" ||
      processStage === "waiting" ||
      processStage === "object_detected");
  const showCapturedFrame = Boolean(capturedImage);
  const hasAnalyzedImage = Boolean(
    result &&
      capturedImage &&
      processStage !== "idle" &&
      processStage !== "waiting" &&
      processStage !== "object_detected" &&
      processStage !== "scanning"
  );
  const showDetectedShapes = Boolean(hasAnalyzedImage && result?.detections?.length);
  const showLightMap = Boolean(
    hasAnalyzedImage &&
      result?.explanation_image &&
      (processStage === "gradcam_result" ||
        processStage === "gemini_result" ||
        processStage === "card_result" ||
        processStage === "error")
  );
  const showCardResult = Boolean(
    processStage === "card_result" && result?.artifact && !result.artifact.error
  );
  const nextRevealMessage =
    processStage === "yolo_result"
      ? "Model AI porównuje kształty i kontury skarbu..."
      : processStage === "gradcam_result"
        ? result?.explanation_image
          ? "AI podświetla najważniejsze miejsca na mapie cieplnej..."
          : "Heatmapy brak, więc skaner uruchamia neonową analizę zdjęcia..."
        : processStage === "gemini_result" && result?.artifact && !result.artifact.error
        ? "Składam kosmiczną Kartę Odkrywcy..."
        : "";

  useEffect(() => {
    const fetchServerStatus = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/status");
        const jsonRes = await response.json();
        setServerStatus(jsonRes.status);
      } catch {
        setServerStatus("Błąd połączenia z serwerem");
      }
    };

    fetchServerStatus();
  }, []);

  useEffect(() => {
    if (!hasStarted) return;

    const startCamera = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        setProcessStage("waiting");
        setStageDetail(stageMessages.waiting);
      } catch (error) {
        console.error("Nie udało się uruchomić kamery:", error);
        setProcessStage("error");
        setStageDetail("Nie udało się uruchomić kamery. Sprawdź uprawnienia przeglądarki.");
      }
    };

    startCamera();
  }, [hasStarted]);

  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);

  useEffect(() => {
    hasStartedRef.current = hasStarted;
  }, [hasStarted]);

  useEffect(() => {
    capturedImageRef.current = capturedImage;
  }, [capturedImage]);

  useEffect(() => {
    resultRef.current = result;
  }, [result]);

  const startMission = () => {
    setHasStarted(true);
    setStageDetail(stageMessages.waiting);
  };

  const openCelebrationModal = useCallback((position: number | null) => {
    if (celebrationButtonTimerRef.current) {
      window.clearTimeout(celebrationButtonTimerRef.current);
    }

    setLeaderboardPosition(position);
    setShowNextTreasureButton(false);
    setShowCelebrationModal(true);
    celebrationButtonTimerRef.current = window.setTimeout(() => {
      setShowNextTreasureButton(true);
      celebrationButtonTimerRef.current = null;
    }, celebrationButtonDelayMs);
  }, []);

  const resetScannerFlow = useCallback(() => {
    if (celebrationButtonTimerRef.current) {
      window.clearTimeout(celebrationButtonTimerRef.current);
      celebrationButtonTimerRef.current = null;
    }

    setShowCelebrationModal(false);
    setShowNextTreasureButton(false);
    setLeaderboardPosition(null);
    setCapturedImage(null);
    setResult(null);
    setImageMetrics({ scaleX: 1, scaleY: 1 });
    setProcessStage("waiting");
    setStageDetail(stageMessages.waiting);
    setHasStarted(true);
    setIsAutoPaused(false);

    capturedImageRef.current = null;
    resultRef.current = null;
    hasMovedRef.current = false;
    countdownStartRef.current = null;
    previousFrameRef.current = null;
    isPausedRef.current = false;
    isScanningRef.current = false;
  }, []);

  const capturePhoto = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = canvas.toDataURL("image/jpeg");
    setCapturedImage(imageData);
    setResult(null);
    setProcessStage("object_detected");
    setStageDetail("Zdjęcie skarbu gotowe. Możesz uruchomić magiczne skanowanie.");
    return imageData;
  }, []);

  const handleScan = useCallback(async (imageDataRaw?: string) => {
    const targetImage = imageDataRaw || capturedImage;

    if (!targetImage) {
      alert("Najpierw zrób zdjęcie skarbu");
      return;
    }

    if (isScanningRef.current) return;

    isScanningRef.current = true;
    setProcessStage("scanning");
    setStageDetail("Skaner przechwytuje dokładnie ten kadr do analizy.");
    setResult(null);

    try {
      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");

      await delay(scanStageDurationsMs.imageCapture);

      setProcessStage("yolo_result");
      setStageDetail("Model AI szuka kształtów i konturów znaleziska.");
      const shapeStageStartedAt = performance.now();

      const response = await fetch(
        `http://localhost:8000/api/detect?model_name=${selectedModelRef.current}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = (await response.json()) as ScanResult;
      setResult(data);
      await waitForMinimumStage(shapeStageStartedAt, scanStageDurationsMs.shapeSearch);

      setStageDetail(
        data.detections?.length
          ? "Księżycowy Tropiciel znalazł kształty skarbu."
          : "Tropiciel nie znalazł jeszcze wyraźnych kształtów."
      );

      setProcessStage("gradcam_result");
      setStageDetail(
        data.explanation_image
          ? "Mapa cieplna pokazuje, gdzie AI widzi najważniejsze cechy."
          : "Heatmapy brak, więc skaner pokazuje zdjęcie z neonową analizą."
      );
      await delay(scanStageDurationsMs.heatmapAnalysis);

      setProcessStage("gemini_result");
      setStageDetail("Gemini tworzy opis i moc karty znaleziska.");
      await delay(scanStageDurationsMs.cardGeneration);

      if (data.artifact?.error) {
        setProcessStage("error");
        setStageDetail(`Błąd tworzenia karty: ${data.artifact.error}`);
        return;
      }

      if (data.artifact) {
        setProcessStage("card_result");
        setStageDetail(stageMessages.card_result);

        try {
          const leaderboardResponse = await fetch("http://localhost:8000/api/leaderboard/add", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              artifact_name: data.artifact.name,
              rarity: data.artifact.rarity,
              power: data.artifact.power,
              xp: data.artifact.xp,
              description: data.artifact.description,
              author: authorRef.current,
              raw_image_base64: targetImage,
            }),
          });

          if (!leaderboardResponse.ok) {
            throw new Error(`Leaderboard save failed: ${leaderboardResponse.status}`);
          }

          const leaderboardData = (await leaderboardResponse.json()) as LeaderboardAddResponse;
          setStageDetail("Kosmiczne znalezisko zapisane w rankingu.");
          openCelebrationModal(getLeaderboardPosition(leaderboardData));
        } catch (dbError) {
          console.error("Nie udało się zapisać w bazie:", dbError);
        }
      }
    } catch (error) {
      console.error("Błąd podczas skanowania:", error);
      setProcessStage("error");
      setStageDetail("Błąd skanowania. Sprawdź połączenie z backendem.");
    } finally {
      isScanningRef.current = false;
    }
  }, [capturedImage, openCelebrationModal]);

  const handleAuthorChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAuthor(value);
    authorRef.current = value;
  };

  useEffect(() => {
    capturePhotoRef.current = capturePhoto;
  }, [capturePhoto]);

  useEffect(() => {
    handleScanRef.current = handleScan;
  }, [handleScan]);

  useEffect(() => {
    return () => {
      if (celebrationButtonTimerRef.current) {
        window.clearTimeout(celebrationButtonTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !capturedImage) return;

    const updateMetrics = () => {
      setImageMetrics({
        scaleX: image.naturalWidth ? image.clientWidth / image.naturalWidth : 1,
        scaleY: image.naturalHeight ? image.clientHeight / image.naturalHeight : 1,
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

    const checkMotion = () => {
      const video = videoRef.current;
      if (
        !hasStartedRef.current ||
        !video ||
        video.readyState !== 4 ||
        isPausedRef.current ||
        isScanningRef.current
      ) {
        setTimeout(() => {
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
            const g = Math.abs(frameData[i + 1] - previousFrameRef.current[i + 1]);
            const b = Math.abs(frameData[i + 2] - previousFrameRef.current[i + 2]);
            if ((r + g + b) / 3 > 30) {
              diffPixels++;
            }
          }

          if (diffPixels > 1000) {
            if (!hasMovedRef.current) {
              setCapturedImage(null);
              setResult(null);
            }

            hasMovedRef.current = true;
            countdownStartRef.current = null;
            setProcessStage("object_detected");
            setStageDetail("Nie ruszaj skarbu, zaraz wykonamy zdjęcie");
          } else if (hasMovedRef.current) {
            if (countdownStartRef.current === null) {
              countdownStartRef.current = Date.now();
            }

            const elapsed = Date.now() - countdownStartRef.current;
            const remaining = Math.ceil((4000 - elapsed) / 1000);

            if (remaining > 0) {
              setProcessStage("object_detected");
              setStageDetail(`Nie ruszaj skarbu, zdjęcie za: ${remaining}s`);
            } else {
              const newImageData = capturePhotoRef.current();
              if (newImageData) {
                isPausedRef.current = true;
                setIsAutoPaused(true);
                void handleScanRef.current(newImageData);
              }

              hasMovedRef.current = false;
              countdownStartRef.current = null;

              setTimeout(() => {
                isPausedRef.current = false;
                setIsAutoPaused(false);
                previousFrameRef.current = null;
              }, 20000);
            }
          } else if (!capturedImageRef.current && !resultRef.current) {
            setProcessStage("waiting");
            setStageDetail("Skaner obserwuje przestrzeń...");
          }
        }

        previousFrameRef.current = new Uint8ClampedArray(frameData);
      }

      setTimeout(() => {
        animationId = requestAnimationFrame(checkMotion);
      }, 100);
    };

    checkMotion();

    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <main className="cosmic-shell">
      <div className="stars-layer" aria-hidden="true" />
      <canvas ref={canvasRef} className="hidden" />

      {screenMode === "start" ? (
        <section className="cosmic-stage start-stage">
          <div className="start-orbit" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="stage-content start-content">
            <p className="cosmic-kicker">Skaner AI ŚFN</p>
            <h1>Kosmiczna misja małych odkrywców</h1>
            <p className="stage-copy">{stageCopy.start}</p>
            <div className="start-actions">
              <button type="button" onClick={startMission} className="primary-button giant-button">
                Start misji
              </button>
              <span className="server-pill">{serverStatus}</span>
            </div>
          </div>
        </section>
      ) : (
        <section className={`cosmic-stage ${screenMode}-stage`}>
          <div className="mission-rail" aria-label="Etapy kosmicznego skanowania">
            {missionSteps.map((step, index) => (
              <div
                key={step}
                className={`mission-dot ${index === missionStepIndex ? "is-active" : ""} ${
                  index < missionStepIndex ? "is-done" : ""
                }`}
              >
                <span>{index + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>

          <div className="stage-grid">
            <div className="stage-panel">
              <p className="cosmic-kicker">Etap {missionStepIndex + 1}</p>
              <h1>{stageMessages[processStage]}</h1>
              <p className="stage-copy">{stageCopy[screenMode]}</p>
              <p className="stage-detail" aria-live="polite">
                {stageDetail}
              </p>

              {screenMode === "prepare" && (
                <div className="scanner-controls">
                  <label>
                    Magiczny pomocnik AI
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      disabled={processStage === "scanning"}
                    >
                      <option value="yolov8">Księżycowy Tropiciel</option>
                      <option value="yolo11">Marsjański Odkrywca</option>
                    </select>
                  </label>

                  <label>
                    Imię odkrywcy
                    <input
                      value={author}
                      onChange={handleAuthorChange}
                      disabled={processStage === "scanning"}
                      placeholder="np. Odkrywca Luna"
                    />
                  </label>

                  <div className="button-row">
                    <button
                      type="button"
                      onClick={capturePhoto}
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
                      Skanuj AI
                    </button>
                  </div>
                </div>
              )}

              {screenMode === "analysis" && (
                <div className="analysis-stack">
                  <div className="result-card is-visible">
                    <p className="result-kicker">Kosmiczne ślady</p>
                    {showDetectedShapes ? (
                      <ul className="detection-list">
                        {result?.detections?.map((det, index) => (
                          <li key={`${det.label}-summary-${index}`}>
                            <span>{softenArtifactWords(det.label)}</span>
                            <strong>{Math.round(det.confidence * 100)}%</strong>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Jeszcze szukamy wyraźnych kształtów skarbu.</p>
                    )}
                  </div>

                  {nextRevealMessage && (
                    <div className="stage-loader">
                      <span />
                      {nextRevealMessage}
                    </div>
                  )}
                </div>
              )}

              {screenMode === "card" && showCardResult && (
                <div className="storybook-card" aria-label="Karta Odkrywcy">
                  <p className="storybook-kicker">Karta Odkrywcy</p>
                  <h2>{softenArtifactWords(result?.artifact?.name)}</h2>
                  <p className="storybook-rarity">
                    Klasa: {softenArtifactWords(result?.artifact?.rarity)}
                  </p>

                  <div className="storybook-details">
                    <p className="storybook-detail-label">Magiczna moc:</p>
                    <p>{softenArtifactWords(result?.artifact?.power)}</p>

                    <p className="storybook-detail-label">Opowieść:</p>
                    <p className="storybook-description">
                      {softenArtifactWords(result?.artifact?.description)}
                    </p>
                  </div>

                  <div className="storybook-xp-chip">+{result?.artifact?.xp} XP</div>
                </div>
              )}

              {isAutoPaused && (
                <p className="pause-note">
                  Autoskaner odpoczywa chwilę po misji, a potem znów wypatruje skarbów.
                </p>
              )}

              {screenMode === "error" && (
                <div className="error-card">
                  <h3>Misja przerwana</h3>
                  <p>{stageDetail}</p>
                </div>
              )}
            </div>

            <div
              className={`media-frame cosmic-media ${
                processStage === "scanning" ? "is-scanning" : ""
              } ${showDetectedShapes ? "has-detections" : ""}`}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className={`camera-feed ${showLiveCamera ? "" : "is-hidden"}`}
              />

              {showCapturedFrame && (
                <img
                  ref={imageRef}
                  src={capturedImage ?? ""}
                  alt="Kosmiczne znalezisko w skanerze"
                  className="camera-feed captured-feed"
                />
              )}

              {(processStage === "scanning" ||
                processStage === "object_detected" ||
                (processStage === "gradcam_result" && !showLightMap)) && (
                <div className="scan-overlay" aria-hidden="true">
                  <div className="scan-grid" />
                  <div className="scan-line" />
                </div>
              )}

              {screenMode === "analysis" && showLightMap && (
                <div className="light-map-panel">
                  <p>Świetlna mapa AI</p>
                  <img
                    src={result?.explanation_image ?? ""}
                    alt="Świetlna mapa pokazuje miejsca ważne dla AI"
                    className="gradcam-image"
                  />
                </div>
              )}

              {showDetectedShapes &&
                result?.detections?.map((det, index) => {
                  return (
                    <div
                      key={`${det.label}-${index}`}
                      className="yolo-box"
                      style={{
                        left: det.x1 * imageMetrics.scaleX,
                        top: det.y1 * imageMetrics.scaleY,
                        width: (det.x2 - det.x1) * imageMetrics.scaleX,
                        height: (det.y2 - det.y1) * imageMetrics.scaleY,
                      }}
                    >
                      <span>
                        {softenArtifactWords(det.label)} ({Math.round(det.confidence * 100)}%)
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </section>
      )}

      {showCelebrationModal && (
        <div className="cosmic-modal-backdrop" role="presentation">
          <div
            className="cosmic-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="celebration-title"
            style={{
              gridTemplateColumns: "1fr",
              minHeight: "min(560px, 88vh)",
              width: "min(720px, 100%)",
              textAlign: "center",
            }}
          >
            <button
              type="button"
              className="modal-close"
              onClick={resetScannerFlow}
              aria-label="Zamknij okienko Brawooo"
            >
              ✕
            </button>

            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                overflow: "hidden",
                pointerEvents: "none",
              }}
            >
              {celebrationConfetti.map((spark, index) => (
                <span
                  key={`${spark.icon}-${index}`}
                  style={{
                    position: "absolute",
                    top: spark.top,
                    left: spark.left,
                    color: spark.color,
                    fontSize: spark.size,
                    filter: "drop-shadow(0 0 16px currentColor)",
                    animation: `slowSpin ${spark.speed} linear infinite`,
                  }}
                >
                  {spark.icon}
                </span>
              ))}
            </div>

            <div
              className="modal-story-panel"
              style={{
                position: "relative",
                zIndex: 1,
                display: "grid",
                minHeight: "inherit",
                placeItems: "center",
                gap: "18px",
              }}
            >
              <div>
                <p className="cosmic-kicker">Misja zakończona</p>
                <h2 id="celebration-title">Brawooo! 🚀</h2>
                <p className="stage-copy" style={{ marginInline: "auto" }}>
                  Twoje kosmiczne znalezisko trafiło do rankingu!
                </p>
              </div>

              <div
                className="stage-detail"
                aria-live="polite"
                style={{
                  display: "grid",
                  gap: "12px",
                  width: "min(440px, 100%)",
                  margin: 0,
                }}
              >
                <p style={{ margin: 0 }}>Zdobyte punkty: +{result?.artifact?.xp ?? 0} XP</p>
                <p style={{ margin: 0 }}>
                  {leaderboardPosition
                    ? `Zająłeś/Zajęłaś miejsce: #${leaderboardPosition}`
                    : "Sprawdź swoje miejsce na drugim monitorze!"}
                </p>
              </div>

              {showNextTreasureButton && (
                <button type="button" className="primary-button giant-button" onClick={resetScannerFlow}>
                  Skanuj kolejny skarb
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
