// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import usLogo from "../assets/uniwersytet-slaski_logo_na_osi_biale.svg";
import Mascot from "../components/Mascot";
import AuthorsNotice from "../components/AuthorsNotice";
import { playMagic, playPop } from "../utils/sfx";
import { speech } from "../utils/tts";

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
  const [selectedArtifact, setSelectedArtifact] =
    useState<LeaderboardItem | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightedCardRef = useRef<HTMLButtonElement | null>(null);
  const hasScrolledRef = useRef(false);

  const isFromScan = searchParams.get("from") === "scan";
  const [activeHighlightId] = useState<string | null>(() =>
    isFromScan && typeof sessionStorage !== "undefined"
      ? sessionStorage.getItem("highlightedEntryId")
      : null,
  );

  useEffect(() => {
    speech.enterStage("leaderboard");

    const fetchRanking = async () => {
      try {
        const response = await fetch("/api/leaderboard");
        if (response.ok) {
          const data = (await response.json()) as LeaderboardResponse;
          setArtifacts(data.recent_artifacts ?? []);
        }
      } catch (error) {
        console.error("Błąd pobierania rankingu:", error);
      }
    };

    void fetchRanking();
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
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedArtifact]);

  const getRarityBadge = (rarity: string) => {
    const r = rarity.toLowerCase();
    if (r.includes("pospolity") || r.includes("zwykły"))
      return "rarity-badge rarity-common";
    if (r.includes("rzadki")) return "rarity-badge rarity-rare";
    if (r.includes("epicki")) return "rarity-badge rarity-epic";
    if (r.includes("legendarny")) return "rarity-badge rarity-legendary";
    return "rarity-badge rarity-cosmic";
  };

  const sortedArtifacts = [...artifacts].sort(
    (a, b) => Number(b.xp) - Number(a.xp),
  );

  const newestArtifactId =
    artifacts.length > 0
      ? [...artifacts].sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        )[0].id
      : null;

  const userHighlightId =
    activeHighlightId &&
    artifacts.some((item) => String(item.id) === String(activeHighlightId))
      ? activeHighlightId
      : null;

  useEffect(() => {
    if (!userHighlightId || hasScrolledRef.current) return;
    const timer = setTimeout(() => {
      const cardEl = highlightedCardRef.current;
      if (!cardEl) return;
      hasScrolledRef.current = true;
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.removeItem("highlightedEntryId");
      }
      setSearchParams({}, { replace: true });
      playMagic();
      cardEl.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 180);
    return () => clearTimeout(timer);
  }, [userHighlightId, artifacts, setSearchParams]);

  const openCard = (item: LeaderboardItem) => {
    playPop();
    setSelectedArtifact(item);
  };

  return (
    <main className="leaderboard-shell">
      <div className="stars-layer" aria-hidden="true" />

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
          <Link to="/" className="header-nav-pill is-back">
            🚀 Wróć do skanera
          </Link>
        </div>
      </header>

      <div className="leaderboard-content">
        <section className="leaderboard-hero glass-panel">
          <div className="leaderboard-hero-copy">
            <h1>🏆 Ranking Odkrywców</h1>
            <p>
              Tutaj trafiają wszystkie zeskanowane skarby i Karty Odkrywców!{" "}
              <strong>Kliknij dowolną kartę poniżej</strong>, aby zobaczyć jej
              zdjęcie oraz opis, albo wróć do skanera i zbadaj własny przedmiot!
            </p>
          </div>

          <div className="leaderboard-hero-actions">
            <div className="discovery-counter">
              <strong>{artifacts.length}</strong>
              <small>Odkrytych skarbów</small>
            </div>
            <Link to="/" className="primary-button giant-button">
              🚀 Skanuj nowy przedmiot!
            </Link>
          </div>
        </section>

        {artifacts.length === 0 ? (
          <div className="empty-orbit glass-panel">
            <Mascot variant="ranking" mood="welcome" />
            <h2>Tablica rekordów czeka na pierwszego odkrywcę!</h2>
            <p>
              Jeszcze nikt nie zapisał swojego znaleziska. Wróć do skanera,
              połóż ciekawy przedmiot pod kamerą i zajmij pierwsze miejsce na
              podium!
            </p>
            <Link
              to="/"
              className="primary-button giant-button"
              style={{ marginTop: "12px" }}
            >
              🚀 Rozpocznij pierwsze skanowanie!
            </Link>
          </div>
        ) : (
          <section className="leaderboard-grid" aria-label="Ranking Odkrywców">
            <div className="leaderboard-section-header">
              <h2>👑 Podium Najlepszych Odkrywców</h2>
              <p>
                Trzy najwyżej punktowane odkrycia. Dotknij karty, aby przeczytać
                jej historię!
              </p>
            </div>

            <div className="leaderboard-podium">
              {sortedArtifacts.slice(0, 3).map((item, index) => {
                const isUserHighlight =
                  userHighlightId != null &&
                  String(item.id) === String(userHighlightId);
                return (
                  <button
                    type="button"
                    key={item.id}
                    ref={isUserHighlight ? highlightedCardRef : undefined}
                    onClick={() => openCard(item)}
                    className={`leaderboard-card rank-${index + 1} ${item.id === newestArtifactId ? "is-newest-card" : ""} ${isUserHighlight ? "is-user-highlight" : ""}`}
                  >
                    {isUserHighlight && (
                      <div className="user-highlight-banner">
                        🎯 Twój zeskanowany skarb!
                      </div>
                    )}
                    <div className="leaderboard-rank">
                      <span>
                        {index === 0 && "👑 "}
                        {index === 1 && "🥈 "}
                        {index === 2 && "🥉 "}#{index + 1}
                      </span>
                      {item.id === newestArtifactId && <strong>🌟 Nowe!</strong>}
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
                        Odkrywca:{" "}
                        <strong>
                          {softenArtifactWords(item.author || "Anonim")}
                        </strong>
                      </p>
                      <small>
                        {new Date(item.timestamp).toLocaleString("pl-PL")}
                      </small>
                    </div>

                    <div className="leaderboard-score">
                      <span className={getRarityBadge(item.rarity)}>
                        {softenArtifactWords(item.rarity)}
                      </span>
                      <strong>+{item.xp} XP</strong>
                      <span className="leaderboard-card-hint">
                        🔍 Kliknij, aby otworzyć kartę
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {sortedArtifacts.length > 3 && (
              <div className="leaderboard-gallery-section">
                <div className="leaderboard-section-header">
                  <h2>
                    🌌 Galeria Wszystkich Znalezisk (
                    {sortedArtifacts.length - 3})
                  </h2>
                  <p>
                    Wszystkie przedmioty zbadane przez uczestników festiwalu:
                  </p>
                </div>

                <div className="leaderboard-gallery">
                  {sortedArtifacts.slice(3).map((item, index) => {
                    const isUserHighlight =
                      userHighlightId != null &&
                      String(item.id) === String(userHighlightId);
                    return (
                      <button
                        type="button"
                        key={item.id}
                        ref={isUserHighlight ? highlightedCardRef : undefined}
                        onClick={() => openCard(item)}
                        className={`leaderboard-card rank-${index + 4} ${item.id === newestArtifactId ? "is-newest-card" : ""} ${isUserHighlight ? "is-user-highlight" : ""}`}
                      >
                        {isUserHighlight && (
                          <div className="user-highlight-banner">
                            🎯 Twój zeskanowany skarb!
                          </div>
                        )}
                        <div className="leaderboard-rank">
                          <span>#{index + 4}</span>
                          {item.id === newestArtifactId && (
                            <strong>🌟 Nowe!</strong>
                          )}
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
                            Odkrywca:{" "}
                            <strong>
                              {softenArtifactWords(item.author || "Anonim")}
                            </strong>
                          </p>
                          <small>
                            {new Date(item.timestamp).toLocaleString("pl-PL")}
                          </small>
                        </div>

                        <div className="leaderboard-score">
                          <span className={getRarityBadge(item.rarity)}>
                            {softenArtifactWords(item.rarity)}
                          </span>
                          <strong>+{item.xp} XP</strong>
                          <span className="leaderboard-card-hint">
                            🔍 Kliknij, aby otworzyć kartę
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="leaderboard-bottom-cta glass-panel">
              <div>
                <h3>Chcesz zdobyć więcej punktów i trafić na podium?</h3>
                <p>
                  Wróć do skanera, wybierz nowy przedmiot i sprawdź, jak
                  rozpozna go sztuczna inteligencja!
                </p>
              </div>
              <Link to="/" className="primary-button giant-button">
                🚀 Wróć do skanera i badaj dalej!
              </Link>
            </div>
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
              ✕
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
                  <p>
                    {softenArtifactWords(selectedArtifact.author || "Anonim")}
                  </p>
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

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="secondary-button"
                >
                  Zamknij podgląd
                </button>
                <Link to="/" className="primary-button">
                  🚀 Skanuj własny przedmiot
                </Link>
              </div>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
