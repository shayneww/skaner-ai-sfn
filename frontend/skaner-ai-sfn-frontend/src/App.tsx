import { useState, useEffect } from "react";

export default function App() {
  const [serverStatus, setServerStatus] = useState("React nie widzi serwera");
  const [image, setImage] = useState<File | null>(null);
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    const fetchServerStatus = async () => {
      const response = await fetch("http://localhost:8000/api/status");
      const jsonRes = await response.json();
      setServerStatus(jsonRes.status);
    };

    fetchServerStatus();
  }, []);

  const handleScan = async () => {
    if (!image) {
      alert("Najpierw wybierz zdjęcie");
      return;
    }

    const formData = new FormData();
    formData.append("file", image);

    const response = await fetch("http://localhost:8000/api/detect", {
      method: "POST",
      body: formData,
    });

    const data = await response.json();
    setResult(data);
  };

  return (
    <div className="text-center relative top-20 text-3xl">
      <p>Frontend</p>
      <p>{serverStatus}</p>

      <div className="mt-10 text-xl">
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files?.[0] || null)}
        />

        <button
          onClick={handleScan}
          className="ml-4 bg-blue-500 text-white px-4 py-2 rounded"
        >
          Skanuj AI
        </button>
      </div>

      {image && (
        <div className="mt-10 relative w-fit mx-auto">
          <img
            src={URL.createObjectURL(image)}
            alt="preview"
            className="max-w-md"
          />

          {result?.detections?.map((det: any, index: number) => (
            <div
              key={index}
              className="absolute border-2 border-green-400"
              style={{
                left: det.x1,
                top: det.y1,
                width: det.x2 - det.x1,
                height: det.y2 - det.y1,
              }}
            >
              <span className="bg-green-400 text-black text-xs px-1">
                {det.label} ({Math.round(det.confidence * 100)}%)
              </span>
            </div>
          ))}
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