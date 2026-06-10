import { useEffect, useState } from "react";

type LeaderboardItem = {
  id: number | string;
  artifact_name: string;
  rarity: string;
  power?: string;
  xp: number;
  description?: string;
  author?: string;
  timestamp: string;
  image_url?: string;
};

type LeaderboardResponse = {
  recent_artifacts?: LeaderboardItem[];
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

export default function Ranking() {
  const [artifacts, setArtifacts] = useState<LeaderboardItem[]>([]);
  const [selectedArtifact, setSelectedArtifact] = useState<LeaderboardItem | null>(null);

  useEffect(() => {
    const fetchRanking = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/leaderboard");
        if (response.ok) {
          const data = (await response.json()) as LeaderboardResponse;
          setArtifacts(data.recent_artifacts ?? []);
        }
      } catch (error) {
        console.error("Błąd pobierania rankingu:", error);
      }
    };

    fetchRanking();
    const intervalId = setInterval(fetchRanking, 5000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedArtifact(null);
    };

    if (selectedArtifact) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "auto";
    }

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedArtifact]);

  const getRarityBadge = (rarity: string) => {
    const r = rarity.toLowerCase();
    if (r.includes("pospolity")) return "rarity-badge rarity-common";
    if (r.includes("rzadki")) return "rarity-badge rarity-rare";
    if (r.includes("epicki")) return "rarity-badge rarity-epic";
    if (r.includes("legendarny")) return "rarity-badge rarity-legendary";
    return "rarity-badge rarity-cosmic";
  };

  return (
    <main className="leaderboard-shell">
      <div className="stars-layer" aria-hidden="true" />

      <section className="leaderboard-hero">
        <p className="cosmic-kicker">Drugi monitor misji</p>
        <h1>Top Odkrywcy</h1>
        <p>
          Ostatnie kosmiczne znaleziska pojawiają się tutaj automatycznie, żeby cała
          załoga mogła śledzić nowe odkrycia.
        </p>
      </section>

      {artifacts.length === 0 ? (
        <div className="empty-orbit">
          <span />
          <h2>Brak kosmicznych znalezisk</h2>
          <p>Gdy skaner odkryje pierwszy skarb, ranking rozbłyśnie tutaj.</p>
        </div>
      ) : (
        <section className="leaderboard-grid" aria-label="Ostatnie kosmiczne znaleziska">
          <div className="leaderboard-section-title">
            <p className="cosmic-kicker">Ranking</p>
            <h2>Ostatnie kosmiczne znaleziska</h2>
          </div>

          {artifacts.map((item, index) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setSelectedArtifact(item)}
              className="leaderboard-card"
            >
              <div className="leaderboard-rank">
                <span>#{index + 1}</span>
                {index === 0 && <strong>Nowe</strong>}
              </div>

              <div className="leaderboard-image">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={softenArtifactWords(item.artifact_name)}
                  />
                ) : (
                  <span>Brak zdjęcia</span>
                )}
              </div>

              <div className="leaderboard-info">
                <h3>{softenArtifactWords(item.artifact_name)}</h3>
                <p>
                  Odkrywca: <strong>{softenArtifactWords(item.author || "Anonim")}</strong>
                </p>
                <small>{new Date(item.timestamp).toLocaleString("pl-PL")}</small>
              </div>

              <div className="leaderboard-score">
                <span className={getRarityBadge(item.rarity)}>
                  {softenArtifactWords(item.rarity)}
                </span>
                <strong>+{item.xp} XP</strong>
              </div>
            </button>
          ))}
        </section>
      )}

      {selectedArtifact && (
        <div
          className="cosmic-modal-backdrop"
          onClick={() => setSelectedArtifact(null)}
        >
          <article
            className="cosmic-modal"
            onClick={(e) => e.stopPropagation()}
            aria-label="Szczegóły kosmicznego znaleziska"
          >
            <button
              type="button"
              onClick={() => setSelectedArtifact(null)}
              className="modal-close"
              aria-label="Zamknij kartę znaleziska"
            >
              X
            </button>

            <div className="modal-image-panel">
              {selectedArtifact.image_url ? (
                <img
                  src={selectedArtifact.image_url}
                  alt={softenArtifactWords(selectedArtifact.artifact_name)}
                />
              ) : (
                <span>Brak zdjęcia</span>
              )}
            </div>

            <div className="modal-story-panel">
              <span className={getRarityBadge(selectedArtifact.rarity)}>
                {softenArtifactWords(selectedArtifact.rarity)}
              </span>
              <h2>{softenArtifactWords(selectedArtifact.artifact_name)}</h2>

              <div className="modal-details">
                <div>
                  <h4>Odkrywca</h4>
                  <p>{softenArtifactWords(selectedArtifact.author || "Anonim")}</p>
                </div>

                <div>
                  <h4>Magiczna moc</h4>
                  <p>{softenArtifactWords(selectedArtifact.power)}</p>
                </div>

                <div>
                  <h4>Wpis z kosmicznego dziennika</h4>
                  <p>{softenArtifactWords(selectedArtifact.description)}</p>
                </div>
              </div>

              <footer className="modal-footer">
                <small>
                  ID: #{selectedArtifact.id}
                  <br />
                  {new Date(selectedArtifact.timestamp).toLocaleString("pl-PL")}
                </small>
                <strong>+{selectedArtifact.xp} XP</strong>
              </footer>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
