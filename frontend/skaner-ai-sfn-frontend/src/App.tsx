import { useState, useEffect, useRef } from "react";

export default function App() {
  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");
  const [result, setResult] = useState<any>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const [screen, setScreen] = useState<"menu" | "camera" | "countdown" | "scanning" | "result">("menu");
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    const fetchServerStatus = async () => {
      const response = await fetch("http://localhost:8000/api/status");
      const jsonRes = await response.json();
      setServerStatus(jsonRes.status);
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

  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = canvas.toDataURL("image/jpeg");
    setCapturedImage(imageData);
    setResult(null);
  };

  const handleScan = async () => {
    if (!capturedImage) {
      alert("Najpierw zrób zdjęcie");
      return;
    }

    const blob = await fetch(capturedImage).then((res) => res.blob());

    const formData = new FormData();
    formData.append("file", blob, "capture.jpg");

    const response = await fetch("http://localhost:8000/api/detect", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    setResult(data);
  };

  return (
    <div className="text-center relative top-10 text-3xl">
      <p>Frontend</p>
      <p>{serverStatus}</p>

      <div className="mt-8">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="mx-auto max-w-md border rounded"
        />

        <canvas ref={canvasRef} className="hidden" />
      </div>

      <div className="mt-6 text-xl">
        <button
          onClick={capturePhoto}
          className="bg-yellow-400 text-black px-4 py-2 rounded mr-4"
        >
          Zrób zdjęcie
        </button>

        <button
          onClick={handleScan}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Skanuj AI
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
        <pre className="mt-10 text-left text-sm mx-auto w-2/3 bg-black text-green-400 p-4 rounded">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </div>
  );
}