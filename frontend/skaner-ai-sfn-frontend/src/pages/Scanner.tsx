import { useState, useEffect, useRef } from "react";

export default function Scanner() {
  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");
  const [result, setResult] = useState<any>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState("yolov8");
  const selectedModelRef = useRef("yolov8");
  const [author, setAuthor] = useState("Odkrywca");
  const authorRef = useRef("Odkrywca");

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const [autoStatus, setAutoStatus] = useState<string>("Oczekuję na przedmiot...");
  const previousFrameRef = useRef<Uint8ClampedArray | null>(null);
  const hasMovedRef = useRef<boolean>(false);
  const countdownStartRef = useRef<number | null>(null);
  const isPausedRef = useRef<boolean>(false);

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
      } catch (error) {
        console.error("Nie udało się uruchomić kamery:", error);
      }
    };

    startCamera();
  }, []);

  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);

  const handleScan = async (imageDataRaw?: string) => {
    const targetImage = imageDataRaw || capturedImage;

    if (!targetImage) {
      alert("Najpierw zrób zdjęcie");
      return;
    }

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

      const data = await response.json();
      setResult(data);

      if (data.artifact && !data.artifact.error) {     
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
              raw_image_base64: targetImage 
            }),
          });
          setAutoStatus("Zarejestrowano pomyślnie");
        } catch (dbError) {
          console.error("Nie udało się zapisać w bazie:", dbError);
        }
      }

    } catch (error) {
      console.error("Błąd podczas skanowania:", error);
      setAutoStatus("Błąd skanowania!");
    }
  };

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
    return imageData;
  };

  const handleAuthorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
      if (!video || video.readyState !== 4 || isPausedRef.current) {
        if (isPausedRef.current) {
          setAutoStatus("Skaner wstrzymany (20 sek)");
        }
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
            if ((r + g + b) / 3 > 30) {
              diffPixels++;
            }
          }
          if (diffPixels > 1000) {
            hasMovedRef.current = true;
            countdownStartRef.current = null;
          } else {
            if (hasMovedRef.current) {
              if (countdownStartRef.current === null) {
                countdownStartRef.current = Date.now();
              }
              const elapsed = Date.now() - countdownStartRef.current;
              const remaining = Math.ceil((4000 - elapsed) / 1000);

              if (remaining > 0) {
                setAutoStatus(`Skanowanie za: ${remaining}s`);
              } else {
                const newImageData = capturePhoto();
                if (newImageData) {
                  handleScan(newImageData);
                }
                hasMovedRef.current = false;
                countdownStartRef.current = null;
                isPausedRef.current = true;

                setTimeout(() => {
                  isPausedRef.current = false;
                  previousFrameRef.current = null;
                  setAutoStatus("Oczekuję na przedmiot...");
                }, 20000);
              }
            } else {
              setAutoStatus("Oczekuję na przedmiot...");
            }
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
    <div className="text-center relative top-10 text-3xl pb-20">
      <p>Frontend</p>
      <p>{serverStatus}</p>

      <div className="mt-8">
        <p className={`mb-4 font-bold ${isPausedRef.current ? "text-red-500" : "text-green-500"}`}>
          {autoStatus}
        </p>
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="mx-auto max-w-md border rounded"
        />

        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="mt-6 text-xl">
        <div className="mb-4">
          <label className="mr-3 font-bold text-cyan-400">
            Wybierz model AI:
          </label>

          <select
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            className="text-black px-4 py-2 rounded"
          >
            <option value="yolov8">YOLOv8</option>
            <option value="yolo11">YOLOv11</option>
          </select>
        </div>

        <div className = "m-8">
          <input
            value={author}
            onChange={handleAuthorChange}
            className="mx-auto block bg-neutral-secondary-medium border border-default-medium text-heading text-sm rounded-base focus:ring-brand focus:border-brand px-3 py-2.5 shadow-xs placeholder:text-body"
            placeholder="autor (odkrywca)"
          />
        </div>

        <button
          onClick={capturePhoto}
          className="bg-yellow-400 text-black px-4 py-2 rounded mr-4"
        >
          Zrób zdjęcie
        </button>

        <button
          onClick={() => handleScan()}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Skanuj AI (Ręcznie)
        </button>
      </div>

      {capturedImage && (
        <div className="mt-10 relative inline-block">
          <img
            ref={imageRef}
            src={capturedImage}
            alt="captured"
            className="max-w-md block"
          />

          {result?.detections?.map((det: any, index: number) => {
            const img = imageRef.current;

            const scaleX = img ? img.width / img.naturalWidth : 1;
            const scaleY = img ? img.height / img.naturalHeight : 1;

            return (
              <div
                key={index}
                className="absolute border-2 border-green-400"
                style={{
                  left: det.x1 * scaleX,
                  top: det.y1 * scaleY,
                  width: (det.x2 - det.x1) * scaleX,
                  height: (det.y2 - det.y1) * scaleY,
                }}
              >
                <span className="bg-green-400 text-black text-xs px-1">
                  {det.label} ({Math.round(det.confidence * 100)}%)
                </span>
              </div>
            );
          })}
        </div>
      )}

      {result && (
        <div className="mt-12 mx-auto w-full max-w-2xl flex flex-col items-center gap-8">
          {result.explanation_image && (
            <div className="border border-cyan-500 rounded-lg p-4 bg-slate-900">
              <h3 className="text-lg font-bold text-cyan-400 mb-4 uppercase tracking-wider">Wyjaśnienie AI</h3>
              <img 
                src={result.explanation_image} 
                alt="wyjaśnialność" 
                className="max-w-md block rounded border border-slate-700"
              />
            </div>
          )}

          {result.artifact && !result.artifact.error && (
            <div className="border-2 border-yellow-500 rounded-2xl p-6 bg-slate-800 shadow-xl text-center w-full max-w-md">
              <p className="text-xs font-bold text-yellow-500 uppercase tracking-widest mb-2">Karta Odkrywcy</p>
              <h2 className="text-3xl font-black text-white mb-2">{result.artifact.name}</h2>
              <p className="text-sm font-bold text-purple-400 uppercase tracking-widest mb-6">Klasa: {result.artifact.rarity}</p>
              
              <div className="bg-slate-900 p-4 rounded-lg text-left mb-6 border border-slate-700">
                <p className="text-sm font-bold text-cyan-400 mb-1">Moc specjalna:</p>
                <p className="text-white mb-4 text-base">{result.artifact.power}</p>
                
                <p className="text-sm font-bold text-slate-400 mb-1">Opis:</p>
                <p className="text-slate-300 italic text-sm">{result.artifact.description}</p>
              </div>
              
              <div className="inline-block bg-green-500 text-white font-black text-2xl px-6 py-2 rounded-full border border-green-400">
                +{result.artifact.xp} XP
              </div>
            </div>
          )}

          {result.artifact?.error && (
            <div className="bg-red-900 text-red-200 p-4 rounded border border-red-500 text-sm">
              Błąd generowania karty: {result.artifact.error}
            </div>
          )}
          
        </div>
      )}
    </div>
  );
}