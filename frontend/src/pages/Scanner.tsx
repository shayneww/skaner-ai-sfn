import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import confetti from "canvas-confetti";
import usLogo from '../assets/uniwersytet-slaski_logo_na_osi_biale.svg';

import type { ScanStage, ScanResult, LeaderboardAddResponse } from "../types/scanner";

import {
  stageMessages,
  stageCopy,
  missionSteps,
  scienceFacts,
  stageTransitions,
  scanStageDurationsMs,
  ttsLines,
  stageSubtitle
} from "../constants/scanner";

import { speak } from "../utils/tts";

import {
  wait,
  getLeaderboardPosition,
  getScreenMode,
  getMissionStepIndex,
  translateDetectionLabel,
  getCardRarityClass,
} from "../utils/scanner";

function UnifiedTip({ stage, detail, hasCapturedImage }: { stage: ScanStage; detail: string; hasCapturedImage: boolean }) {
  const fact = scienceFacts[stage];
  
  let bodyText = fact?.body;
  if (stage === "object_detected" && !hasCapturedImage) {
    bodyText = "Skaner zaraz automatycznie wykona zdjęcie i rozpocznie analizę. Poczekaj na analizę...";
  }

  return (
    <aside className="unified-tip" aria-label="Wskazówka systemu">
      <div className="unified-tip-header">
        <span className="unified-tip-emoji" aria-hidden="true">💡</span>
        <p className="unified-tip-title">CZY WIEDZIAŁEŚ?</p>
      </div>
      <div className="unified-tip-content">
        <p className="unified-tip-detail" aria-live="polite">{detail}</p>
        {fact && (
          <div className="unified-tip-fact">
            <span className="unified-tip-fact-emoji" aria-hidden="true">{fact.emoji}</span>
            <p><strong>{fact.title}:</strong> {bodyText}</p>
          </div>
        )}
      </div>
    </aside>
  );
}

function StageFlashBanner({ stage, flashKey }: { stage: ScanStage; flashKey: number }) {
  const meta = stageTransitions[stage];
  if (!meta) return null;

  return (
    <div key={flashKey} className="stage-flash-banner" aria-hidden="true">
      <span className="stage-flash-emoji">{meta.emoji}</span>
      <span className="stage-flash-label">{meta.label}</span>
      <p className="stage-flash-kid">{meta.kidLine}</p>
    </div>
  );
}

function ActivationGridOverlay() {
  return (
    <div className="activation-overlay scientific-mode">
      <div className="scientific-header">
        <p className="kicker">Głęboka Sieć Neuronowa</p>
        <p className="sub">Przetwarzanie tensorów: [1, 3, 224, 224] → 🚀</p>
      </div>
      
      <svg className="neural-svg" viewBox="0 0 500 240" preserveAspectRatio="xMidYMid meet">
        {/* Połączenia warstw */}
        <g className="nn-lines">
          {/* L1 -> L2 */}
          {[...Array(5)].map((_, i) => 
            [...Array(8)].map((_, j) => (
              <line key={`l1-${i}-${j}`} x1="80" y1={40 + i * 40} x2="180" y2={30 + j * 26} className="nn-line" style={{ animationDelay: `${Math.random() * 2}s` }} />
            ))
          )}
          {/* L2 -> L3 */}
          {[...Array(8)].map((_, i) => 
            [...Array(6)].map((_, j) => (
              <line key={`l2-${i}-${j}`} x1="180" y1={30 + i * 26} x2="320" y2={45 + j * 30} className="nn-line" style={{ animationDelay: `${1 + Math.random() * 2}s` }} />
            ))
          )}
          {/* L3 -> L4 */}
          {[...Array(6)].map((_, i) => 
            [...Array(3)].map((_, j) => (
              <line key={`l3-${i}-${j}`} x1="320" y1={45 + i * 30} x2="420" y2={60 + j * 60} className="nn-line" style={{ animationDelay: `${2 + Math.random() * 2}s` }} />
            ))
          )}
        </g>
        
        {/* Węzły */}
        <g className="nn-nodes">
          {/* Wejście (5) */}
          {[...Array(5)].map((_, i) => <circle key={`n1-${i}`} cx="80" cy={40 + i * 40} r="6" className="nn-node input-node" style={{ animationDelay: `${Math.random()}s` }} />)}
          {/* Ukryta 1 (8) */}
          {[...Array(8)].map((_, i) => <circle key={`n2-${i}`} cx="180" cy={30 + i * 26} r="5" className="nn-node hidden-node" style={{ animationDelay: `${Math.random() + 0.5}s` }} />)}
          {/* Ukryta 2 (6) */}
          {[...Array(6)].map((_, i) => <circle key={`n3-${i}`} cx="320" cy={45 + i * 30} r="5" className="nn-node hidden-node" style={{ animationDelay: `${Math.random() + 1}s` }} />)}
          {/* Wyjście (3) */}
          {[...Array(3)].map((_, i) => <circle key={`n4-${i}`} cx="420" cy={60 + i * 60} r="8" className="nn-node output-node" style={{ animationDelay: `${Math.random() + 1.5}s` }} />)}
        </g>
      </svg>
      
      <div className="matrix-rain">
        {/* Pseudo-dane numeryczne żeby dodać powagi */}
        <p>Wagi: W¹=[8x5], W²=[6x8], W³=[3x6]</p>
        <p>Aktywacja: ReLU(x) = max(0, x) | Softmax</p>
      </div>
    </div>
  );
}

function GeminiOverlay({ imageUrl }: { imageUrl: string }) {
  return (
    <div className="gemini-overlay">
      <img src={imageUrl} alt="" />
      <div className="gemini-sparkles">✨</div>
      <div className="spinner" style={{ borderColor: 'var(--moon)', borderTopColor: 'transparent', margin: '8px 0' }}></div>
      <p>Tworzę Kartę Odkrywcy...</p>
    </div>
  );
}



function CnnScannerOverlay({ imageUrl, outCanvasRef }: { imageUrl: string, outCanvasRef: React.RefObject<HTMLCanvasElement | null> }) {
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
  const [stageDetail, setStageDetail] = useState(stageMessages.idle);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const featureMapCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imageMetrics, setImageMetrics] = useState({ scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 });
  const [selectedModel, setSelectedModel] = useState("yolov8");
  const [author, setAuthor] = useState("Odkrywca");
  const [leaderboardPosition, setLeaderboardPosition] = useState<number | null>(null);
  const [stageFlashKey, setStageFlashKey] = useState(0);
  const [titlePopKey, setTitlePopKey] = useState(0);

  const selectedModelRef = useRef("yolov8");
  const streamRef = useRef<MediaStream | null>(null);
  const authorRef = useRef("Odkrywca");
  const hasStartedRef = useRef(false);
  const capturedImageRef = useRef<string | null>(null);
  const resultRef = useRef<ScanResult | null>(null);
  const capturePhotoRef = useRef<(isAuto?: boolean) => string | null>(() => null);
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
  const missionStepIndex = getMissionStepIndex(screenMode, processStage);

  const showLiveCamera =
    !capturedImage &&
    (processStage === "idle" || processStage === "waiting" || processStage === "object_detected");

  const showCapturedFrame = Boolean(capturedImage && !showLiveCamera);
  const showCardResult = Boolean(processStage === "card_result" && result?.artifact && !result.artifact.error);
  const [isStageActive, setIsStageActive] = useState(true);
  // Zmienne pomocnicze stanu do sterowania widocznoci elementw
  const isCnnStage = processStage === "scanning" && isStageActive;
  const showYoloBoxes = processStage === "yolo_result" && isStageActive && Boolean(result?.detections?.length);
  const showGradcamHeatmap = processStage === "gradcam_result" && isStageActive && Boolean(result?.explanation_image);
  const showActivationGrid = processStage === "activation_grid" && isStageActive;
  const showGeminiOverlay = processStage === "gemini_result" && isStageActive;

  const bumpStageTransition = useCallback((stage: ScanStage) => {
    if (stageTransitions[stage]) {
      setStageFlashKey((k) => k + 1);
    }
    setTitlePopKey((k) => k + 1);
  }, []);

  const nextRevealMessage =
    processStage === "activation_grid"
      ? "Szukam kształtów…"
      : processStage === "yolo_result"
        ? result?.explanation_image
          ? "Nakładam mapę ciepła Grad-CAM…"
          : "Przekazuję dane do Gemini…"
        : processStage === "gradcam_result"
          ? "Przekazuję dane do Gemini…"
        : processStage === "gemini_result" && result?.artifact && !result.artifact.error
            ? "Piszę Kartę Odkrywcy…"
            : "";



  useEffect(() => {
    const fetchServerStatus = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/status");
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
        /* autoplay policy — ok on kiosk */
      }
    };

    const startCamera = async () => {
      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        await attachStream(stream);
        setProcessStage("waiting");
        setStageDetail(stageMessages.waiting);
      } catch (error) {
        console.error("Nie udało się uruchomić kamery:", error);
        setProcessStage("error");
        setStageDetail("Nie udało się uruchomić kamery. Sprawdź uprawnienia przeglądarki.");
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
    };
  }, [hasStarted]);

  useEffect(() => { selectedModelRef.current = selectedModel; }, [selectedModel]);
  useEffect(() => { hasStartedRef.current = hasStarted; }, [hasStarted]);
  useEffect(() => { capturedImageRef.current = capturedImage; }, [capturedImage]);
  useEffect(() => { resultRef.current = result; }, [result]);
  
  useEffect(() => {
    if (ttsLines[processStage]) {
      speak(ttsLines[processStage]!);
    }
  }, [processStage]);

  const startMission = () => {
    setHasStarted(true);
    setStageDetail(stageMessages.waiting);
  };

  const reattachCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    let stream = streamRef.current;
    const trackDead = stream?.getVideoTracks().some((t) => t.readyState === "ended");

    if (!stream || trackDead) {
      try {
        if (stream) stream.getTracks().forEach((t) => t.stop());
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        streamRef.current = stream;
      } catch (error) {
        console.error("Nie udało się wznowić kamery:", error);
        return;
      }
    }

    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      /* ignore */
    }
  }, []);

  const resetScannerFlow = useCallback(() => {
    setLeaderboardPosition(null);
    setCapturedImage(null);
    setResult(null);
    setImageMetrics({ scaleX: 1, scaleY: 1, offsetX: 0, offsetY: 0 });
    setProcessStage("waiting");
    setStageDetail("Połóż kolejny skarb w okienku! 🧭");
    setHasStarted(true);

    capturedImageRef.current = null;
    resultRef.current = null;
    hasMovedRef.current = false;
    countdownStartRef.current = null;
    previousFrameRef.current = null;
    isPausedRef.current = false;
    isScanningRef.current = false;

    requestAnimationFrame(() => {
      void reattachCamera();
    });
  }, [reattachCamera]);

  const capturePhoto = useCallback((isAuto: boolean | any = false): string | null => {
    const auto = isAuto === true;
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
    isPausedRef.current = true;
    setResult(null);
    setProcessStage("object_detected");
    if (auto) {
      setStageDetail("Poczekaj na analizę... Sztuczna Inteligencja właśnie bada Twój artefakt!");
    } else {
      setStageDetail("Aby poddać znaleziony przedmiot analizie, wybierz model skanera oraz kliknij przycisk Skanuj.");
    }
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
    setIsStageActive(false);
    setProcessStage("scanning");
    bumpStageTransition("scanning");
    setStageDetail("Patrz - okienko skanuje zdjęcie i rośnie mapa cech!");

    const transition = async (stage: ScanStage, detail: string, durationMs: number) => {
      setIsStageActive(false);
      setProcessStage(stage);
      setStageDetail(detail);
      bumpStageTransition(stage);
      await wait(3200);
      setIsStageActive(true);
      await wait(durationMs);
    };

    try {
      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");

      const apiPromise = fetch(
        `http://localhost:8000/api/detect?model_name=${selectedModelRef.current}`,
        { method: "POST", body: formData }
      ).then((res) => res.json() as Promise<ScanResult>);

      await wait(3200);
      setIsStageActive(true);

      const [data] = await Promise.all([apiPromise, wait(scanStageDurationsMs.scanning)]);
      setResult(data);

      await transition("activation_grid", "Neurony świecą mocniej tam, gdzie coś im pasuje! 💡", scanStageDurationsMs.activationGrid);
      await transition("yolo_result", "Zielone ramki = rzeczy, które AI rozpoznało! 🟩", scanStageDurationsMs.yoloResult);

      const gradcamDuration = data.explanation_image ? scanStageDurationsMs.gradcamResult : scanStageDurationsMs.gradcamSkip;
      await transition(
        "gradcam_result",
        data.explanation_image ? "Mapa ciepła pokazuje, gdzie AI patrzyło najmocniej! 🔥" : "Tym razem bez heatmapy - lecimy dalej!",
        gradcamDuration
      );

      await transition("gemini_result", "Gemini wymyśla imię i historię twojego skarbu... ✍", scanStageDurationsMs.geminiResult);

      if (data.artifact?.error) {
        setProcessStage("error");
        setStageDetail(`Ups! ${data.artifact.error}`);
        return;
      }

      if (data.artifact) {
        setProcessStage("card_result");
        bumpStageTransition("card_result");
        setStageDetail(stageMessages.card_result);
        
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#ffd700', '#ff8c00', '#ff0080', '#00ff00', '#00ffff']
        });
        await wait(scanStageDurationsMs.cardReveal);

        try {
          const leaderboardResponse = await fetch("http://localhost:8000/api/leaderboard/add", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              artifact_name: data.artifact?.name || "Tajemniczy Artefakt",
              rarity: data.artifact?.rarity || "Zwykły",
              power: data.artifact?.power || 10,
              xp: data.artifact?.xp || 5,
              description: data.artifact?.description || "Brak opisu",
              author: authorRef.current,
              raw_image_base64: targetImage,
            }),
          });

          if (leaderboardResponse.ok) {
            const leaderboardData = (await leaderboardResponse.json()) as LeaderboardAddResponse;
            setLeaderboardPosition(getLeaderboardPosition(leaderboardData));
          }
        } catch (dbError) {
          console.error("Błąd zapisu rankingu:", dbError);
        }
      }
    } catch (error) {
      console.error("Błąd podczas skanowania:", error);
      setProcessStage("error");
      setStageDetail("Błąd skanowania. Sprawdź połączenie z backendem.");
    } finally {
      isScanningRef.current = false;
    }
  }, [capturedImage, bumpStageTransition]);

  const submitToLeaderboard = async () => {
    if (!result?.artifact || !capturedImage) return;
    try {
      const leaderboardResponse = await fetch("http://localhost:8000/api/leaderboard/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artifact_name: result.artifact.name || "Tajemniczy Artefakt",
          rarity: result.artifact.rarity || "Zwykły",
          power: result.artifact.power || 10,
          xp: result.artifact.xp || 5,
          description: result.artifact.description || "Brak opisu",
          author: author,
          raw_image_base64: capturedImage,
        }),
      });

      if (leaderboardResponse.ok) {
        const leaderboardData = (await leaderboardResponse.json()) as LeaderboardAddResponse;
        setLeaderboardPosition(getLeaderboardPosition(leaderboardData));
      }
    } catch (dbError) {
      console.error("Błąd zapisu rankingu:", dbError);
    }
  };

  const handleAuthorChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAuthor(e.target.value);
    authorRef.current = e.target.value;
  };

  useEffect(() => { capturePhotoRef.current = capturePhoto; }, [capturePhoto]);
  useEffect(() => { handleScanRef.current = handleScan; }, [handleScan]);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !capturedImage) return;

    const updateMetrics = () => {
      const scale = Math.max(
        image.naturalWidth ? image.clientWidth / image.naturalWidth : 1,
        image.naturalHeight ? image.clientHeight / image.naturalHeight : 1
      );
      const offsetX = (image.clientWidth - (image.naturalWidth * scale)) / 2;
      const offsetY = (image.clientHeight - (image.naturalHeight * scale)) / 2;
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

    const checkMotion = () => {
      const video = videoRef.current;
      if (!hasStartedRef.current || !video || video.readyState !== 4 || isPausedRef.current || isScanningRef.current) {
        setTimeout(() => { animationId = requestAnimationFrame(checkMotion); }, 100);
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
            if (countdownStartRef.current === null) countdownStartRef.current = Date.now();
            const elapsed = Date.now() - countdownStartRef.current;
            const remaining = Math.ceil((5000 - elapsed) / 1000);

            if (remaining > 0) {
              setProcessStage("object_detected");
              setStageDetail(`Nie dotykaj znaleziska — zdjęcie za ${remaining}s ⏳`);
            } else {
              const newImageData = capturePhotoRef.current(true);
              if (newImageData) {
                isPausedRef.current = true;
                void handleScanRef.current(newImageData);
              }
              hasMovedRef.current = false;
              countdownStartRef.current = null;
              setTimeout(() => {
                isPausedRef.current = false;
                previousFrameRef.current = null;
              }, 120000);
            }
          } else if (!capturedImageRef.current && !resultRef.current) {
            setProcessStage("waiting");
            setStageDetail("Sztuczna inteligencja sama wykryje przedmiot położony na skanerze!");
          }
        }
        previousFrameRef.current = new Uint8ClampedArray(frameData);
      }
      setTimeout(() => { animationId = requestAnimationFrame(checkMotion); }, 100);
    };

    checkMotion();
    return () => cancelAnimationFrame(animationId);
  }, []);

  return (
    <main className="cosmic-shell">
      <div className="stars-layer" aria-hidden="true" />
      <canvas ref={canvasRef} className="hidden" />

      {hasStarted && <StageFlashBanner stage={processStage} flashKey={stageFlashKey} />}

      <header className="global-header">
        <img src={usLogo} alt="Logo Uniwersytetu Śląskiego" className="header-logo" />
        <h2>UNIWERSYTET ŚLĄSKI 2026 - PROJEKT SKANER AI</h2>
      </header>

      {!hasStarted ? (
        <section className="cosmic-stage start-stage">
          <div className="start-orbit" aria-hidden="true">
            <span /><span /><span />
          </div>
          <div className="start-content glass-panel">
            <p className="cosmic-kicker">Skaner AI · Festiwal Nauki</p>
            <h1>Kosmiczna misja małych odkrywców</h1>
            <p className="stage-copy">{stageCopy.start}</p>
            <div className="start-actions">
              <button type="button" onClick={startMission} className="primary-button giant-button">
                Start misji
              </button>
              <span className={`server-pill ${serverOk ? "" : "is-error"}`}>{serverStatus}</span>
            </div>
          </div>
        </section>
      ) : (
        <section className={`cosmic-stage mission-stage ${screenMode}-stage`}>
          {missionStepIndex >= 0 && (
            <nav className="mission-rail" aria-label="Etapy misji">
              {missionSteps.map((step, index) => (
                <div
                  key={step.label}
                  className={`mission-dot ${index === missionStepIndex ? "is-active" : ""} ${
                    index < missionStepIndex ? "is-done" : ""
                  }`}
                >
                  <span className="mission-dot-emoji" aria-hidden="true">{step.emoji}</span>
                  <p className="mission-dot-label">{step.label}</p>
                  <p className="mission-dot-hint">{step.hint}</p>
                </div>
              ))}
            </nav>
          )}

          <div className="stage-grid">
            <div className="stage-panel glass-panel">
              {screenMode !== "card" && (
                <>
                  {missionStepIndex >= 0 && (
                    <p className="cosmic-kicker">Etap {missionStepIndex + 1} · {missionSteps[Math.max(0, missionStepIndex)]?.emoji} {missionSteps[Math.max(0, missionStepIndex)]?.label}</p>
                  )}
                  {missionStepIndex === -1 && processStage !== "idle" && (
                    <p className="cosmic-kicker">Etap 0 · 👁️ Oczekuję na przedmiot</p>
                  )}
                  <h1 key={titlePopKey} className="is-transitioning">{stageMessages[processStage]}</h1>
                  {processStage !== "idle" && (
                    <p className="stage-copy">{stageSubtitle[processStage] || stageCopy[screenMode]}</p>
                  )}
                  
                  {processStage !== "idle" && <UnifiedTip stage={processStage} detail={stageDetail} hasCapturedImage={!!capturedImage} />}

                  {processStage === "scanning" && (
                    <div className="feature-map-panel is-in-panel">
                      <p className="feature-map-label">Mapa Cech (Wektory Tensorów)</p>
                      <div className="feature-map-wrapper">
                        <canvas ref={featureMapCanvasRef} className="feature-map-canvas" />
                        <div className="feature-map-matrix">
                          {Array.from({ length: 48 }).map((_, i) => {
                            const val = Math.random();
                            return (
                              <span key={i} style={{ animationDelay: `${val * 2}s`, opacity: 0.2 + val * 0.8 }}>
                                {val.toFixed(2)}
                              </span>
                            );
                          })}
                        </div>
                      </div>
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
                      onChange={(e) => setSelectedModel(e.target.value)}
                      disabled={processStage === "scanning"}
                    >
                      <option value="yolov8">Księżycowy Tropiciel (Model YOLO V8)</option>
                      <option value="yolo11">Marsjański Odkrywca (Model YOLO V11)</option>
                    </select>
                  </label>
                  <div className="inline-flex flex-col gap-4">
                    <label>Akcja ręczna</label>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={capturePhoto} disabled={processStage === "scanning"} className="secondary-button">
                        Zrób zdjęcie
                      </button>
                      <button type="button" onClick={() => void handleScan()} disabled={processStage === "scanning"} className="primary-button">
                        Uruchom Skaner AI
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {screenMode === "analysis" && (
                <div className="analysis-stack">
                  {showYoloBoxes && (
                    <div className="result-card is-visible">
                      <p className="result-kicker">🎯 Rozpoznane Kształty</p>
                      <ul className="detection-list">
                        {result?.detections?.map((det, index) => (
                          <li key={`${det.label}-${index}`}>
                            {translateDetectionLabel(det.label)} <span>{Math.round(det.confidence * 100)}%</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {nextRevealMessage && (
                    <div className="stage-loader">
                      <span className="stage-loader-dot" />
                      <span>{nextRevealMessage}</span>
                    </div>
                  )}
                </div>
              )}

              {screenMode === "card" && showCardResult && (
                <article className={`storybook-card ${getCardRarityClass(result?.artifact?.rarity)}`}>
                  <p className="storybook-kicker">Misja zakończona 🏆</p>
                  <h2>{result?.artifact?.name}</h2>
                  <p className="storybook-rarity">Klasa: {result?.artifact?.rarity}</p>

                  <div className="storybook-details">
                    <p className="storybook-detail-label">Magiczna moc</p>
                    <p>{result?.artifact?.power}</p>
                    <p className="storybook-detail-label">Opowieść</p>
                    <p className="storybook-description">{result?.artifact?.description}</p>
                  </div>

                  <div className="storybook-xp-chip">+{result?.artifact?.xp} XP</div>
                  
                  {leaderboardPosition === null ? (
                    <div className="author-input-section storybook-card rarity-legendary" style={{ marginTop: '24px', padding: '16px' }}>
                      <p className="storybook-kicker">🏆 Nagroda Odkrywcy!</p>
                      <label style={{ display: 'block', marginBottom: '8px', color: 'var(--moon)', fontWeight: 'bold' }}>Zapisz swoje znalezisko w dzienniku pokładowym i wejdź do rankingu!</label>
                      <input
                        value={author}
                        onChange={handleAuthorChange}
                        placeholder="np. Odkrywca Jasiu"
                        style={{ padding: '12px', width: '100%', borderRadius: '8px', border: '2px solid var(--gold)', background: 'var(--space-darker)', color: 'white', fontSize: '1.1rem', outline: 'none', boxShadow: '0 0 15px rgba(255, 215, 0, 0.2)' }}
                      />
                      <button onClick={submitToLeaderboard} className="primary-button" style={{ marginTop: '16px', width: '100%', background: 'linear-gradient(90deg, #ffd700, #ff8c00)' }}>
                        🚀 Potwierdź wpis do Dziennika
                      </button>
                      <button onClick={resetScannerFlow} className="secondary-button" style={{ marginTop: '12px', width: '100%' }}>
                        Pomiń i skanuj dalej
                      </button>
                    </div>
                  ) : (
                    <div className="storybook-ranking storybook-card rarity-epic" style={{ marginTop: '24px' }}>
                      <p className="storybook-kicker">🌟 Kosmiczny Awans!</p>
                      <p style={{ fontSize: '1.2rem', marginBottom: '16px' }}>Wskakujesz na <strong>#{leaderboardPosition}</strong> miejsce w rankingu kosmicznym!</p>
                      <button onClick={resetScannerFlow} className="primary-button giant-button" style={{ width: '100%' }}>
                        Skanuj kolejny skarb!
                      </button>
                    </div>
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
                    <p className="storybook-description">Mózg maszyny niczego tu nie rozpoznał. Spróbuj położyć obiekt wyraźniej na środku lub popraw oświetlenie, by pomóc AI dostrzec kształty!</p>
                  </div>

                  <button onClick={resetScannerFlow} className="primary-button giant-button" style={{ marginTop: '24px', width: '100%' }}>
                    Spróbuj ponownie
                  </button>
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

              {isCnnStage && capturedImage && <CnnScannerOverlay imageUrl={capturedImage} outCanvasRef={featureMapCanvasRef} />}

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

              {showGeminiOverlay && capturedImage && <GeminiOverlay imageUrl={capturedImage} />}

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
                      {translateDetectionLabel(det.label)} {Math.round(det.confidence * 100)}%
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