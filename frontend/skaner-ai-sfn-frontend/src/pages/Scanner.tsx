import { useEffect, useRef, useState, type ChangeEvent } from "react";

type ScanStage =
  | "idle"
  | "waiting"
  | "object_detected"
  | "scanning"
  | "yolo_result"
  | "gradcam_result"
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

const stageMessages: Record<ScanStage, string> = {
  idle: "Uruchamiam kamerę...",
  waiting: "Oczekuję na przedmiot...",
  object_detected: "Wykryto obiekt",
  scanning: "AI skanuje obraz...",
  yolo_result: "Model YOLO wykrył obiekty",
  gradcam_result: "Grad-CAM pokazuje, na które fragmenty obrazu patrzył model",
  card_result: "Wygenerowano Kartę Odkrywcy",
  error: "Wystąpił błąd skanowania",
};

const workflowSteps = [
  "Kamera / oczekiwanie",
  "Wykrycie przedmiotu",
  "Start skanowania",
  "AI analizuje obraz",
  "Wynik YOLO",
  "Wyjaśnienie Grad-CAM",
  "Karta Odkrywcy",
];

const progressIndexByStage: Record<ScanStage, number> = {
  idle: 0,
  waiting: 0,
  object_detected: 2,
  scanning: 3,
  yolo_result: 4,
  gradcam_result: 5,
  card_result: 6,
  error: 0,
};

const revealDelayMs = 900;

const delay = (ms: number) =>
  new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });

export default function Scanner() {
  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");
  const [processStage, setProcessStage] = useState<ScanStage>("idle");
  const [stageDetail, setStageDetail] = useState(stageMessages.idle);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("yolov8");
  const [author, setAuthor] = useState("Odkrywca");
  const [isAutoPaused, setIsAutoPaused] = useState(false);

  const selectedModelRef = useRef("yolov8");
  const authorRef = useRef("Odkrywca");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const previousFrameRef = useRef<Uint8ClampedArray | null>(null);
  const hasMovedRef = useRef(false);
  const countdownStartRef = useRef<number | null>(null);
  const isPausedRef = useRef(false);
  const isScanningRef = useRef(false);

  const currentProgressIndex =
    processStage === "error" && result?.detections?.length
      ? 5
      : progressIndexByStage[processStage];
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
  const showYoloResult = Boolean(hasAnalyzedImage && result?.detections?.length);
  const showGradCamResult = Boolean(
    hasAnalyzedImage &&
      result?.explanation_image &&
      (processStage === "gradcam_result" ||
        processStage === "card_result" ||
        processStage === "error")
  );
  const showCardResult = Boolean(
    processStage === "card_result" && result?.artifact && !result.artifact.error
  );
  const nextRevealMessage =
    processStage === "yolo_result" && result?.explanation_image
      ? "Przygotowuję wyjaśnienie Grad-CAM..."
      : processStage === "gradcam_result" && result?.artifact && !result.artifact.error
        ? "Tworzę Kartę Odkrywcy..."
        : "";

  useEffect(() => {
    const fetchServerStatus = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/status");
        const jsonRes = await response.json();
        setServerStatus(jsonRes.status);
      } catch (e) {
        setServerStatus("Błąd połączenia z serwerem");
      }
    };

    fetchServerStatus();
  }, []);

  useEffect(() => {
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
  }, []);

  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);

  const capturePhoto = (): string | null => {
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
    setStageDetail("Zdjęcie gotowe. Start skanowania po kliknięciu przycisku.");
    return imageData;
  };

  const handleScan = async (imageDataRaw?: string) => {
    const targetImage = imageDataRaw || capturedImage;

    if (!targetImage) {
      alert("Najpierw zrób zdjęcie");
      return;
    }

    if (isScanningRef.current) return;

    isScanningRef.current = true;
    setProcessStage("scanning");
    setStageDetail(stageMessages.scanning);
    setResult(null);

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

      setProcessStage("yolo_result");
      setStageDetail(
        data.detections?.length
          ? stageMessages.yolo_result
          : "Model YOLO nie wykrył obiektów"
      );

      if (data.explanation_image) {
        await delay(revealDelayMs);
        setProcessStage("gradcam_result");
        setStageDetail(stageMessages.gradcam_result);
      }

      if (data.artifact?.error) {
        setProcessStage("error");
        setStageDetail(`Błąd generowania karty: ${data.artifact.error}`);
        return;
      }

      if (data.artifact) {
        await delay(revealDelayMs);
        setProcessStage("card_result");
        setStageDetail(stageMessages.card_result);

        try {
          await fetch("http://localhost:8000/api/leaderboard/add", {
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
          setStageDetail("Zarejestrowano pomyślnie");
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
  };

  const handleAuthorChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAuthor(value);
    authorRef.current = value;
  };

  useEffect(() => {
    const motionCanvas = document.createElement("canvas");
    motionCanvas.width = 160;
    motionCanvas.height = 120;
    const ctx = motionCanvas.getContext("2d");

    let animationId: number;

    const checkMotion = () => {
      const video = videoRef.current;
      if (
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
            setStageDetail("Przytrzymaj przedmiot nieruchomo. Start skanowania za chwilę.");
          } else if (hasMovedRef.current) {
            if (countdownStartRef.current === null) {
              countdownStartRef.current = Date.now();
            }

            const elapsed = Date.now() - countdownStartRef.current;
            const remaining = Math.ceil((4000 - elapsed) / 1000);

            if (remaining > 0) {
              setProcessStage("object_detected");
              setStageDetail(`Start skanowania za: ${remaining}s`);
            } else {
              const newImageData = capturePhoto();
              if (newImageData) {
                isPausedRef.current = true;
                setIsAutoPaused(true);
                void handleScan(newImageData);
              }

              hasMovedRef.current = false;
              countdownStartRef.current = null;

              setTimeout(() => {
                isPausedRef.current = false;
                setIsAutoPaused(false);
                previousFrameRef.current = null;
              }, 20000);
            }
          } else if (!capturedImage && !result) {
            setProcessStage("waiting");
            setStageDetail(stageMessages.waiting);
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
    <main className="scan-shell">
      <section className="scan-hero">
        <div>
          <p className="scan-kicker">Skaner AI ŚFN</p>
          <h1>Laboratorium rozpoznawania artefaktów</h1>
          <p className="scan-copy">
            Ustaw przedmiot w kadrze. Aplikacja przeprowadzi Cię przez kolejne
            etapy: kamera, YOLO, Grad-CAM i Karta Odkrywcy.
          </p>
        </div>
        <div className="server-pill">{serverStatus}</div>
      </section>

      <section className="workflow-panel" aria-label="Etapy skanowania">
        {workflowSteps.map((step, index) => {
          const isActive = index === currentProgressIndex && processStage !== "error";
          const isDone = index < currentProgressIndex && processStage !== "error";

          return (
            <div
              key={step}
              className={`workflow-step ${isActive ? "is-active" : ""} ${
                isDone ? "is-done" : ""
              }`}
            >
              <span>{index + 1}</span>
              <p>{step}</p>
            </div>
          );
        })}
      </section>

      <section className="scanner-layout">
        <div className="camera-card">
          <div className={`stage-banner stage-${processStage}`}>
            <div>
              <p className="stage-label">Aktualny etap</p>
              <h2>{stageMessages[processStage]}</h2>
            </div>
            <p>{stageDetail}</p>
          </div>

          <div
            className={`media-frame ${
              processStage === "scanning" ? "is-scanning" : ""
            } ${showYoloResult ? "has-yolo" : ""}`}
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
                alt="Zeskanowany przedmiot"
                className="camera-feed captured-feed"
              />
            )}

            {(processStage === "scanning" || processStage === "object_detected") && (
              <div className="scan-overlay" aria-hidden="true">
                <div className="scan-grid" />
                <div className="scan-line" />
              </div>
            )}

            {showYoloResult &&
              result?.detections?.map((det, index) => {
                const img = imageRef.current;
                const scaleX = img ? img.width / img.naturalWidth : 1;
                const scaleY = img ? img.height / img.naturalHeight : 1;

                return (
                  <div
                    key={`${det.label}-${index}`}
                    className="yolo-box"
                    style={{
                      left: det.x1 * scaleX,
                      top: det.y1 * scaleY,
                      width: (det.x2 - det.x1) * scaleX,
                      height: (det.y2 - det.y1) * scaleY,
                    }}
                  >
                    <span>
                      {det.label} ({Math.round(det.confidence * 100)}%)
                    </span>
                  </div>
                );
              })}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          <div className="scanner-controls">
            <label>
              Model AI
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                disabled={processStage === "scanning"}
              >
                <option value="yolov8">YOLOv8</option>
                <option value="yolo11">YOLOv11</option>
              </select>
            </label>

            <label>
              Odkrywca
              <input
                value={author}
                onChange={handleAuthorChange}
                disabled={processStage === "scanning"}
                placeholder="autor (odkrywca)"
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
                Start skanowania
              </button>
            </div>
          </div>

          {isAutoPaused && (
            <p className="pause-note">
              Automatyczne wykrywanie jest chwilowo wstrzymane po skanie.
            </p>
          )}
        </div>

        <aside className="result-stack" aria-live="polite">
          <div className={`result-card ${showYoloResult ? "is-visible" : ""}`}>
            <p className="result-kicker">Etap 5</p>
            <h3>Model YOLO wykrył obiekty</h3>
            {showYoloResult ? (
              <ul className="detection-list">
                {result?.detections?.map((det, index) => (
                  <li key={`${det.label}-summary-${index}`}>
                    <span>{det.label}</span>
                    <strong>{Math.round(det.confidence * 100)}%</strong>
                  </li>
                ))}
              </ul>
            ) : (
              <p>Wynik pojawi się po zakończeniu skanowania.</p>
            )}
          </div>

          <div className={`result-card ${showGradCamResult ? "is-visible" : ""}`}>
            <p className="result-kicker">Etap 6</p>
            <h3>Wyjaśnienie AI przez Grad-CAM</h3>
            {showGradCamResult ? (
              <img
                src={result?.explanation_image ?? ""}
                alt="Grad-CAM pokazuje fragmenty obrazu ważne dla modelu"
                className="gradcam-image"
              />
            ) : (
              <p>Grad-CAM pojawi się po wyniku YOLO.</p>
            )}
          </div>

          <div className={`artifact-stage ${showCardResult ? "is-visible" : ""}`}>
            <p className="result-kicker">Etap 7</p>
            <h3>Karta Odkrywcy</h3>
            {showCardResult ? (
              <div className="legacy-artifact-card">
                <p className="legacy-artifact-kicker">Karta Odkrywcy</p>
                <h2>{result?.artifact?.name}</h2>
                <p className="legacy-artifact-rarity">
                  Klasa: {result?.artifact?.rarity}
                </p>

                <div className="legacy-artifact-details">
                  <p className="legacy-detail-label">Moc specjalna:</p>
                  <p>{result?.artifact?.power}</p>

                  <p className="legacy-detail-label">Opis:</p>
                  <p className="legacy-description">{result?.artifact?.description}</p>
                </div>

                <div className="legacy-xp-chip">
                  +{result?.artifact?.xp} XP
                </div>
              </div>
            ) : (
              <p>Karta zostanie wygenerowana po analizie Grad-CAM.</p>
            )}
          </div>

          {nextRevealMessage && (
            <div className="stage-loader">
              <span />
              {nextRevealMessage}
            </div>
          )}

          {processStage === "error" && (
            <div className="error-card">
              <h3>Nie udało się zakończyć sekwencji</h3>
              <p>{stageDetail}</p>
            </div>
          )}
        </aside>
      </section>
    </main>
  );
}
