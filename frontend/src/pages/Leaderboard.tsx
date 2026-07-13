import { useEffect, useState } from "react";
import usLogo from '../assets/uniwersytet-slaski_logo_na_osi_biale.svg';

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

  const newestArtifactId = artifacts.length > 0 
    ? [...artifacts].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0].id 
    : null;

  return (
    <main className="leaderboard-shell">
      <div className="stars-layer" aria-hidden="true" />
      
      <header className="global-header">
        <img src={usLogo} alt="Logo Uniwersytetu Śląskiego" className="header-logo" />
        <h2>UNIWERSYTET ŚLĄSKI 2026 - PROJEKT SKANER AI</h2>
      </header>

      <div className="leaderboard-content">
        <section className="leaderboard-hero">
          <div>
            <h1>Top Odkrywcy</h1>
            <p>
              To tutaj trafiają najlepsze i najrzadsze okazy ze skanera. 
              Rywalizuj z innymi i zajmij najwyższe miejsce na podium!
            </p>
          </div>

          <div className="discovery-counter" style={{ textAlign: 'right', background: 'rgba(4, 14, 46, 0.6)', padding: '16px 32px', borderRadius: '16px', border: '1px solid rgba(139, 244, 255, 0.2)' }}>
            <p className="cosmic-kicker" style={{ margin: 0, fontSize: '0.9rem', color: 'var(--muted)' }}>Baza Danych</p>
            <h2 style={{ margin: '8px 0 0', fontSize: '2.5rem', color: 'var(--gold)' }}>{artifacts.length}</h2>
            <small style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>Znalezisk online</small>
          </div>
        </section>

        {artifacts.length === 0 ? (
          <div className="empty-orbit">
            <span />
            <h2>Brak kosmicznych znalezisk</h2>
            <p>Gdy skaner odkryje pierwszy skarb, ranking rozbłyśnie tutaj.</p>
          </div>
        ) : (
          <section className="leaderboard-grid" aria-label="Ranking Odkrywców">
            <div className="leaderboard-podium">
              {[...artifacts]
                .sort((a, b) => b.xp - a.xp)
                .slice(0, 3)
                .map((item, index) => (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => setSelectedArtifact(item)}
                    className={`leaderboard-card rank-${index + 1}`}
                  >
                    <div className="leaderboard-rank">
                      <span>
                        {index === 0 && "👑 "}
                        {index === 1 && "🥈 "}
                        {index === 2 && "🥉 "}
                        #{index + 1}
                      </span>
                      {item.id === newestArtifactId && <strong>Nowe</strong>}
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
            </div>

            {artifacts.length > 3 && (
              <div style={{ marginTop: '32px' }}>
                <div className="leaderboard-gallery">
                  {[...artifacts]
                    .sort((a, b) => b.xp - a.xp)
                    .slice(3)
                    .map((item, index) => (
                      <button
                        type="button"
                        key={item.id}
                        onClick={() => setSelectedArtifact(item)}
                        className={`leaderboard-card rank-${index + 4}`}
                      >
                        <div className="leaderboard-rank">
                          <span>#{index + 4}</span>
                          {item.id === newestArtifactId && <strong>Nowe</strong>}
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
                </div>
              </div>
            )}
          </section>
        )}
      </div>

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
