// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import usLogo from "../assets/uniwersytet-slaski_logo_na_osi_biale.svg";
import Mascot from "../components/Mascot";
import AuthorsNotice from "../components/AuthorsNotice";
import { playMagic, playPop } from "../utils/sfx";
import { speech } from "../utils/tts";
import { softenArtifactWords } from "../utils/scanner";
import { useLanguage } from "../utils/i18n";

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

export default function Ranking() {
  const { t } = useLanguage();
  const lb = t.leaderboard;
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
    if (r.includes("pospolity") || r.includes("zwykły") || r.includes("common"))
      return "rarity-badge rarity-common";
    if (r.includes("rzadki") || r.includes("rare"))
      return "rarity-badge rarity-rare";
    if (r.includes("epicki") || r.includes("epic"))
      return "rarity-badge rarity-epic";
    if (r.includes("legendarny") || r.includes("legendary"))
      return "rarity-badge rarity-legendary";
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
            alt={t.ui.headerLogoAlt}
            className="header-logo"
          />
          <h2>{t.ui.headerBrand}</h2>
        </div>
        <div className="header-actions">
          <AuthorsNotice />
          <Link to="/" className="header-nav-pill is-back">
            {t.ui.headerBackToScanner}
          </Link>
        </div>
      </header>

      <div className="leaderboard-content">
        <section className="leaderboard-hero glass-panel">
          <div className="leaderboard-hero-copy">
            <h1>{lb.heroTitle}</h1>
            <p>
              {lb.heroLeadBefore}
              <strong>{lb.heroLeadStrong}</strong>
              {lb.heroLeadAfter}
            </p>
          </div>

          <div className="leaderboard-hero-actions">
            <div className="discovery-counter">
              <strong>{artifacts.length}</strong>
              <small>{lb.discoveredLabel}</small>
            </div>
            <Link to="/" className="primary-button giant-button">
              {lb.scanNewBtn}
            </Link>
          </div>
        </section>

        {artifacts.length === 0 ? (
          <div className="empty-orbit glass-panel">
            <Mascot variant="ranking" mood="welcome" />
            <h2>{lb.emptyTitle}</h2>
            <p>{lb.emptyCopy}</p>
            <Link
              to="/"
              className="primary-button giant-button"
              style={{ marginTop: "12px" }}
            >
              {lb.startFirstScanBtn}
            </Link>
          </div>
        ) : (
          <section className="leaderboard-grid" aria-label={lb.gridAria}>
            <div className="leaderboard-section-header">
              <h2>{lb.podiumTitle}</h2>
              <p>{lb.podiumSub}</p>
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
                        {lb.userHighlightBanner}
                      </div>
                    )}
                    <div className="leaderboard-rank">
                      <span>
                        {index === 0 && "👑 "}
                        {index === 1 && "🥈 "}
                        {index === 2 && "🥉 "}#{index + 1}
                      </span>
                      {item.id === newestArtifactId && (
                        <strong>{lb.newBadge}</strong>
                      )}
                    </div>

                    <div className="leaderboard-image">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={softenArtifactWords(item.artifact_name)}
                        />
                      ) : (
                        <span>{lb.noPhoto}</span>
                      )}
                    </div>

                    <div className="leaderboard-info">
                      <h3>{softenArtifactWords(item.artifact_name)}</h3>
                      <p>
                        {lb.explorerPrefix}{" "}
                        <strong>
                          {softenArtifactWords(
                            item.author || lb.anonymousExplorer,
                          )}
                        </strong>
                      </p>
                      <small>
                        {new Date(item.timestamp).toLocaleString(lb.locale)}
                      </small>
                    </div>

                    <div className="leaderboard-score">
                      <span className={getRarityBadge(item.rarity)}>
                        {softenArtifactWords(item.rarity)}
                      </span>
                      <strong>+{item.xp} XP</strong>
                      <span className="leaderboard-card-hint">
                        {lb.clickCardHint}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {sortedArtifacts.length > 3 && (
              <div className="leaderboard-gallery-section">
                <div className="leaderboard-section-header">
                  <h2>{lb.galleryTitle(sortedArtifacts.length - 3)}</h2>
                  <p>{lb.gallerySub}</p>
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
                            {lb.userHighlightBanner}
                          </div>
                        )}
                        <div className="leaderboard-rank">
                          <span>#{index + 4}</span>
                          {item.id === newestArtifactId && (
                            <strong>{lb.newBadge}</strong>
                          )}
                        </div>

                        <div className="leaderboard-image">
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={softenArtifactWords(item.artifact_name)}
                            />
                          ) : (
                            <span>{lb.noPhoto}</span>
                          )}
                        </div>

                        <div className="leaderboard-info">
                          <h3>{softenArtifactWords(item.artifact_name)}</h3>
                          <p>
                            {lb.explorerPrefix}{" "}
                            <strong>
                              {softenArtifactWords(
                                item.author || lb.anonymousExplorer,
                              )}
                            </strong>
                          </p>
                          <small>
                            {new Date(item.timestamp).toLocaleString(lb.locale)}
                          </small>
                        </div>

                        <div className="leaderboard-score">
                          <span className={getRarityBadge(item.rarity)}>
                            {softenArtifactWords(item.rarity)}
                          </span>
                          <strong>+{item.xp} XP</strong>
                          <span className="leaderboard-card-hint">
                            {lb.clickCardHint}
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
                <h3>{lb.bottomCtaTitle}</h3>
                <p>{lb.bottomCtaCopy}</p>
              </div>
              <Link to="/" className="primary-button giant-button">
                {lb.bottomCtaBtn}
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
            aria-label={lb.modalAria}
          >
            <button
              type="button"
              onClick={() => setSelectedArtifact(null)}
              className="modal-close"
              aria-label={lb.modalCloseAria}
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
                <span>{lb.noPhoto}</span>
              )}
            </div>

            <div className="modal-story-panel">
              <span className={getRarityBadge(selectedArtifact.rarity)}>
                {softenArtifactWords(selectedArtifact.rarity)}
              </span>
              <h2>{softenArtifactWords(selectedArtifact.artifact_name)}</h2>

              <div className="modal-details">
                <div>
                  <h4>{lb.modalExplorerHeading}</h4>
                  <p>
                    {softenArtifactWords(
                      selectedArtifact.author || lb.anonymousExplorer,
                    )}
                  </p>
                </div>

                <div>
                  <h4>{lb.modalPowerHeading}</h4>
                  <p>{softenArtifactWords(selectedArtifact.power)}</p>
                </div>

                <div>
                  <h4>{lb.modalStoryHeading}</h4>
                  <p>{softenArtifactWords(selectedArtifact.description)}</p>
                </div>
              </div>

              <footer className="modal-footer">
                <small>
                  ID: #{selectedArtifact.id}
                  <br />
                  {new Date(selectedArtifact.timestamp).toLocaleString(
                    lb.locale,
                  )}
                </small>
                <strong>+{selectedArtifact.xp} XP</strong>
              </footer>

              <div className="modal-actions">
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="secondary-button"
                >
                  {lb.modalCloseBtn}
                </button>
                <Link to="/" className="primary-button">
                  {lb.modalScanOwnBtn}
                </Link>
              </div>
            </div>
          </article>
        </div>
      )}
    </main>
  );
}
