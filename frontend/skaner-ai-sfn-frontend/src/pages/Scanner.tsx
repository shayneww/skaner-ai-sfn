import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";

type ScanStage =
  | "idle"
  | "waiting"
  | "object_detected"
  | "scanning"
  | "yolo_result"
  | "gradcam_result"
  | "activation_grid"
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
  activation_grid: "Siatka aktywacji AI",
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
  imageCapture: 15000,
  shapeSearch: 15000,
  heatmapAnalysis: 15000,
  activationGrid: 15000,
  cardGeneration: 15000,
  cardVisible: 15000,
} as const;

const celebrationConfetti = [
  { icon: "✦", top: "10%", left: "12%", color: "var(--moon)", size: "2rem", speed: "7s" },
  { icon: "★", top: "18%", left: "78%", color: "var(--star)", size: "2.2rem", speed: "8s" },
  { icon: "✶", top: "32%", left: "8%", color: "var(--pink)", size: "1.8rem", speed: "6s" },
  { icon: "🚀", top: "20%", left: "48%", color: "var(--star)", size: "2.4rem", speed: "9s" },
  { icon: "✦", top: "62%", left: "14%", color: "var(--green)", size: "2rem", speed: "7.5s" },
  { icon: "★", top: "70%", left: "82%", color: "var(--moon)", size: "1.9rem", speed: "6.8s" },
  { icon: "✶", top: "82%", left: "42%", color: "var(--pink)", size: "2.1rem", speed: "8.2s" },
] as const;

const activationValues = Array.from({ length: 80 }, (_, index) => {
  const wave = Math.sin(index * 1.73) * 0.32 + Math.cos(index * 0.41) * 0.21 + 0.48;
  return Math.max(0.05, Math.min(0.98, Number(wave.toFixed(2))));
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
    processStage === "activation_grid" ||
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

const getActivationCellClass = (value: number) => {
  if (value >= 0.82) {
    return "border-[#ffe78a]/70 bg-[#ffe78a]/75 text-[#081338] shadow-[0_0_24px_rgba(255,231,138,0.44)]";
  }

  if (value >= 0.62) {
    return "border-[#76ffc8]/60 bg-[#76ffc8]/45 text-white shadow-[0_0_22px_rgba(118,255,200,0.34)]";
  }

  if (value >= 0.38) {
    return "border-[#8bf4ff]/45 bg-[#8bf4ff]/24 text-[#dffbff] shadow-[0_0_18px_rgba(139,244,255,0.2)]";
  }

  return "border-[#ff8ad8]/30 bg-[#ff8ad8]/12 text-[#ffd8f4]";
};

function AiVisionGrid({ capturedImage, processStage }: {
  capturedImage: string | null;
  processStage: ScanStage;
}) {
  const heading =
    processStage === "activation_grid"
      ? "Mapa aktywacji neuronów"
      : "Wykrywanie kształtów i wzorców";

  const detail =
    processStage === "activation_grid"
      ? "Najważniejsze cechy rozświetlają się na mapie"
      : "AI analizuje wzorce obrazu...";

  return (
    <div className="pointer-events-none absolute inset-4 z-[3] grid grid-cols-[minmax(190px,0.72fr)_minmax(300px,1.28fr)] gap-4 rounded-[26px] border border-[#8bf4ff]/30 bg-[#02081c]/78 p-4 shadow-[0_0_52px_rgba(139,244,255,0.18)] backdrop-blur-md">
      <div className="grid min-h-0 content-between overflow-hidden rounded-[22px] border border-[#ffe78a]/25 bg-[#040c28]/80 p-4">
        <div>
          <p className="m-0 text-[0.7rem] font-black uppercase tracking-[0.18em] text-[#ffe78a]">
            Obraz wejściowy
          </p>
          <p className="mt-2 text-[clamp(1.2rem,2vw,2rem)] font-black uppercase leading-none text-white">
            Strefa skanowania
          </p>
        </div>

        <div className="relative mt-4 aspect-[4/3] overflow-hidden rounded-[18px] border border-[#8bf4ff]/25 bg-[#06133c]">
          {capturedImage ? (
            <img
              src={capturedImage}
              alt=""
              className="h-full w-full object-cover opacity-50 mix-blend-screen"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm font-black uppercase tracking-[0.14em] text-[#a9c8f7]">
              Kamera live
            </div>
          )}
          <div className="absolute inset-0 bg-[linear-gradient(rgba(139,244,255,0.16)_1px,transparent_1px),linear-gradient(90deg,rgba(139,244,255,0.16)_1px,transparent_1px)] bg-[length:22px_22px]" />
          <div className="absolute left-0 right-0 top-1/2 h-[3px] bg-gradient-to-r from-transparent via-[#8bf4ff] to-transparent shadow-[0_0_24px_rgba(139,244,255,0.9)]" />
        </div>
      </div>

      <div className="grid min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-3 rounded-[22px] border border-[#76ffc8]/25 bg-[#05102f]/82 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="m-0 text-[0.7rem] font-black uppercase tracking-[0.18em] text-[#8bf4ff]">
              {heading}
            </p>
            <p className="m-0 mt-1 text-sm font-bold text-[#a9c8f7]">{detail}</p>
          </div>
          <span className="rounded-full border border-[#76ffc8]/35 bg-[#76ffc8]/12 px-3 py-1 text-xs font-black uppercase tracking-[0.12em] text-[#d9fff1]">
            confidence map
          </span>
        </div>

        <div className="grid min-h-0 grid-cols-10 gap-1.5">
          {activationValues.map((value, index) => (
            <span
              key={`${value}-${index}`}
              className={`grid min-h-0 place-items-center rounded-md border px-1 text-[clamp(0.52rem,0.72vw,0.76rem)] font-black tabular-nums ${getActivationCellClass(value)}`}
            >
              {value.toFixed(2)}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-[0.68rem] font-black uppercase tracking-[0.12em] text-[#a9c8f7]">
          <span className="rounded-full border border-[#ff8ad8]/25 bg-[#ff8ad8]/10 px-2 py-1">niska</span>
          <span className="rounded-full border border-[#8bf4ff]/25 bg-[#8bf4ff]/10 px-2 py-1">średnia</span>
          <span className="rounded-full border border-[#ffe78a]/30 bg-[#ffe78a]/12 px-2 py-1">wysoka</span>
        </div>
      </div>
    </div>
  );
}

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
      processStage === "gradcam_result"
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
        : processStage === "activation_grid"
          ? "AI analizuje wzorce obrazu..."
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

  const resetScannerFlow = useCallback(() => {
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
    setStageDetail("Skaner wysyła przechwycony kadr do kosmicznego laboratorium.");

    try {
      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");

      const response = await fetch(
        `http://localhost:8000/api/detect?model_name=${selectedModelRef.current}`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = (await response.json()) as ScanResult;
      setResult(data);

      setProcessStage("scanning");
      setStageDetail("Skaner przechwytuje dokładnie ten kadr do analizy.");
      await wait(scanStageDurationsMs.imageCapture);

      setProcessStage("yolo_result");
      setStageDetail("Model AI szuka kształtów i konturów znaleziska.");
      await wait(scanStageDurationsMs.shapeSearch);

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
      await wait(scanStageDurationsMs.heatmapAnalysis);

      setProcessStage("activation_grid");
      setStageDetail("Siatka aktywacji pokazuje, które wzorce AI uznała za ważne.");
      await wait(scanStageDurationsMs.activationGrid);

      setProcessStage("gemini_result");
      setStageDetail("Gemini tworzy opis i moc karty znaleziska.");
      await wait(scanStageDurationsMs.cardGeneration);

      if (data.artifact?.error) {
        setProcessStage("error");
        setStageDetail(`Błąd tworzenia karty: ${data.artifact.error}`);
        return;
      }

      if (data.artifact) {
        setProcessStage("card_result");
        setStageDetail(stageMessages.card_result);
        await wait(scanStageDurationsMs.cardVisible);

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
          setLeaderboardPosition(getLeaderboardPosition(leaderboardData));
          setStageDetail("Kosmiczne znalezisko zapisane w rankingu.");
        } catch (dbError) {
          console.error("Nie udało się zapisać w bazie:", dbError);
          setLeaderboardPosition(null);
        }

        setShowNextTreasureButton(true);
        setShowCelebrationModal(true);
      }
    } catch (error) {
      console.error("Błąd podczas skanowania:", error);
      setProcessStage("error");
      setStageDetail("Błąd skanowania. Sprawdź połączenie z backendem.");
    } finally {
      isScanningRef.current = false;
    }
  }, [capturedImage]);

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
    <main className="cosmic-shell h-screen max-h-screen overflow-hidden">
      <div className="stars-layer" aria-hidden="true" />
      <canvas ref={canvasRef} className="hidden" />

      {screenMode === "start" ? (
        <section className="cosmic-stage start-stage h-screen max-h-screen overflow-hidden">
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
        <section
          className={`cosmic-stage ${screenMode}-stage grid-rows-[auto_minmax(0,1fr)] h-screen max-h-screen overflow-hidden`}
        >
          <div className="mission-rail shrink-0" aria-label="Etapy kosmicznego skanowania">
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

          <div
            className={`stage-grid h-full min-h-0 max-h-full ${
              screenMode === "card" ? "!grid-cols-1 place-items-center" : ""
            }`}
          >
            <div
              className={`stage-panel !min-h-0 h-full max-h-full ${
                screenMode === "card"
                  ? "!items-center !justify-center !p-[clamp(14px,2vh,28px)] overflow-visible"
                  : "overflow-hidden"
              }`}
            >
              {screenMode !== "card" && (
                <>
                  <p className="cosmic-kicker">Etap {missionStepIndex + 1}</p>
                  <h1>{stageMessages[processStage]}</h1>
                  <p className="stage-copy">{stageCopy[screenMode]}</p>
                  <p className="stage-detail" aria-live="polite">
                    {stageDetail}
                  </p>
                </>
              )}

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
                <div
                  className="storybook-card !mt-0 !max-w-[min(34rem,92vw)] !p-[clamp(16px,2.4vh,30px)] break-words [&_.storybook-details]:!mb-[clamp(12px,1.8vh,20px)] [&_.storybook-details]:!p-[clamp(12px,1.8vh,18px)] [&_.storybook-xp-chip]:!text-[clamp(1.05rem,2.2vh,1.5rem)] [&_h2]:!text-[clamp(1.45rem,3vh,2.8rem)]"
                  aria-label="Karta Odkrywcy"
                >
                  <p className="storybook-kicker">Karta Odkrywcy</p>
                  <h2>{result?.artifact?.name}</h2>
                  <p className="storybook-rarity">
                    Klasa: {result?.artifact?.rarity}
                  </p>

                  <div className="storybook-details">
                    <p className="storybook-detail-label">Magiczna moc:</p>
                    <p>{result?.artifact?.power}</p>

                    <p className="storybook-detail-label">Opowieść:</p>
                    <p className="storybook-description">
                      {result?.artifact?.description}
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
              className={`media-frame cosmic-media !min-h-0 h-full max-h-full ${
                screenMode === "card" ? "hidden" : ""
              } ${processStage === "scanning" ? "is-scanning" : ""} ${
                showDetectedShapes ? "has-detections" : ""
              }`}
            >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className={`camera-feed !max-h-full ${showLiveCamera ? "" : "is-hidden"}`}
                />

                {showCapturedFrame && (
                  <img
                    ref={imageRef}
                    src={capturedImage ?? ""}
                    alt="Kosmiczne znalezisko w skanerze"
                    className="camera-feed captured-feed !max-h-full"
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

                {processStage === "activation_grid" && (
                  <AiVisionGrid capturedImage={capturedImage} processStage={processStage} />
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
            className="cosmic-modal !grid-cols-1 !max-h-[82vh] w-[min(560px,92vw)] text-center"
            role="dialog"
            aria-modal="true"
            aria-labelledby="celebration-title"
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
              className="pointer-events-none absolute inset-0 overflow-hidden"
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
              className="modal-story-panel relative z-[1] grid place-items-center gap-4 !p-[clamp(24px,4vh,34px)]"
            >
              <div>
                <p className="cosmic-kicker">Misja zakończona</p>
                <h2 id="celebration-title">Brawooo! 🚀</h2>
                <p className="stage-copy mx-auto">
                  Twoje kosmiczne znalezisko trafiło do rankingu!
                </p>
              </div>

              <div
                className="stage-detail !m-0 grid w-[min(440px,100%)] gap-3"
                aria-live="polite"
              >
                <p className="m-0">Zdobyte punkty: +{result?.artifact?.xp} XP</p>
                <p className="m-0">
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
