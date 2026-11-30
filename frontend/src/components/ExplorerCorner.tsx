// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import confetti from "canvas-confetti";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { scienceFacts } from "../constants/scanner";
import type { ScanStage } from "../types/scanner";
import { speak, speech } from "../utils/tts";
import { playError, playMagic, playPop, playSuccess } from "../utils/sfx";
import Mascot, { type MascotMood } from "./Mascot";
import { ScienceIllustration } from "./ScienceIllustration";

/* Kącik małego odkrywcy na ekranie startowym.
   Gierki ze „skaner-ai-stare” (ciekawostki, rozgrzewka, sekretna zagadka
   pikseli) żyją w zakładkach obok dotychczasowej ilustracji „Od pikseli do
   cech”, która jest pierwszą, domyślną zakładką — nic z obecnego ekranu nie
   znika, a panel nie rośnie, bo wszystkie zakładki dzielą jedno miejsce. */

const explorerFacts = [
  {
    emoji: "🧠",
    title: "AI uczy się jak człowiek!",
    text: "Pokazujemy komputerowi tysiące zdjęć, żeby sam odkrył wzorce — trochę jak nauka nowych słówek ze słownika!",
  },
  {
    emoji: "🧩",
    title: "Od kresek do całych kształtów",
    text: "Sztuczny mózg najpierw zauważa proste linie i kolory, a dopiero potem łączy je w całe przedmioty, jak klocki Lego.",
  },
  {
    emoji: "📸",
    title: "Zdjęcie to dla komputera liczby",
    text: "Komputer nie widzi kolorów tak jak my. Każdy mały punkcik (piksel) na ekranie to dla niego po prostu liczba!",
  },
  {
    emoji: "🕵️",
    title: "AI też może się pomylić!",
    text: "Sztuczna inteligencja nie wie wszystkiego na pewno — ona po prostu zgaduje na podstawie tego, czego się nauczyła.",
  },
  {
    emoji: "🔥",
    title: "Gdzie patrzy sztuczny mózg?",
    text: "Dzięki kolorowej mapie ciepła naukowcy mogą podejrzeć, na które miejsca na zdjęciu komputer spojrzał najmocniej!",
  },
  {
    emoji: "💡",
    title: "Błędy pomagają się uczyć",
    text: "Kiedy komputer się pomyli, programiści dają mu wskazówkę. Każda pomyłka sprawia, że następnym razem zadziała lepiej!",
  },
  {
    emoji: "🚀",
    title: "AI pomaga naukowcom",
    text: "Sztuczna inteligencja pomaga badać daleki kosmos, przewidywać pogodę i pomaga lekarzom w szpitalach.",
  },
];

/* Mini-gra: dziecko odsłania kilka pikseli i zgaduje, co się pod nimi chowa.
   Nagrodą jest sekretna ciekawostka oraz nowa, dumna mina robota. */
type PixelPuzzle = {
  emoji: string;
  correctId: string;
  answers: { id: string; label: string }[];
  praise: string;
  secret: { emoji: string; title: string; text: string };
};

const PIXEL_TILE_COUNT = 12;
const PIXEL_PEEKS = 5;

/* Poprawna polska odmiana: 1 podgląd, 3 podglądy, 5 podglądów. */
const peekLabel = (count: number) => {
  if (count === 1) return "1 podgląd";
  if (count >= 2 && count <= 4) return `${count} podglądy`;
  return `${count} podglądów`;
};

const pixelPuzzles: PixelPuzzle[] = [
  {
    emoji: "🐱",
    correctId: "cat",
    answers: [
      { id: "cat", label: "🐱 Kot" },
      { id: "dog", label: "🐶 Pies" },
      { id: "bear", label: "🐻 Miś" },
    ],
    praise: "Jesteś mistrzem pikseli! Wystarczyło kilka kratek.",
    secret: {
      emoji: "🎛️",
      title: "AI widzi świat w kratkę",
      text: "Zdjęcie to siatka pikseli, a każdy piksel to liczba. Model zaczyna od garstki liczb i dopiero z nich skleja kształty — tak jak Ty przed chwilą!",
    },
  },
  {
    emoji: "🚀",
    correctId: "rocket",
    answers: [
      { id: "plane", label: "✈️ Samolot" },
      { id: "rocket", label: "🚀 Rakieta" },
      { id: "helicopter", label: "🚁 Helikopter" },
    ],
    praise: "Brawo! Rakieta rozpoznana po kilku pikselach.",
    secret: {
      emoji: "🧱",
      title: "Sieć uczy się warstwami",
      text: "Pierwsze warstwy widzą tylko kreski i kolory, kolejne łączą je w kształty, a ostatnie poznają całe przedmioty. Dlatego AI na początku widzi niewyraźnie!",
    },
  },
  {
    emoji: "🍕",
    correctId: "pizza",
    answers: [
      { id: "pizza", label: "🍕 Pizza" },
      { id: "cake", label: "🎂 Tort" },
      { id: "sandwich", label: "🥪 Kanapka" },
    ],
    praise: "Pysznie rozpoznane! Tak właśnie zgaduje model.",
    secret: {
      emoji: "📊",
      title: "AI mówi, jak bardzo jest pewna",
      text: "Model nie odpowiada tylko „tak” albo „nie”. Podaje procent pewności, na przykład 92%. Dzięki temu wiemy, kiedy warto sprawdzić jeszcze raz.",
    },
  },
];

/* Zakładka 1: dotychczasowa ilustracja + możliwość przejścia przez kolejne kroki misji. */
const lessonStages: ScanStage[] = [
  "scanning",
  "yolo_result",
  "gradcam_result",
  "activation_grid",
  "gemini_result",
];

function HowAiWorks() {
  const [lessonIndex, setLessonIndex] = useState(0);
  const nextLesson = () => {
    const next = (lessonIndex + 1) % lessonStages.length;
    setLessonIndex(next);
    speech.enterStage(`corner-lesson-${next}`);
    const fact = scienceFacts[lessonStages[next]];
    if (fact) void speak(fact.title);
  };
  return (
    <div className="corner-lessons">
      <ScienceIllustration stage={lessonStages[lessonIndex]} compact />
      <div className="corner-lessons-nav">
        <div
          className="fact-dots"
          aria-label={`Krok ${lessonIndex + 1} z ${lessonStages.length}`}
        >
          {lessonStages.map((stage, index) => (
            <span
              key={stage}
              className={index === lessonIndex ? "is-active" : ""}
            />
          ))}
        </div>
        <button className="fact-next-button" type="button" onClick={nextLesson}>
          {lessonIndex === lessonStages.length - 1
            ? "Od początku"
            : "Następny krok"}{" "}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

/* Zakładka 2: karuzela ciekawostek. Odznaka po obejrzeniu wszystkich. */
function FactCarousel({ onDone }: { onDone: () => void }) {
  const [factIndex, setFactIndex] = useState(0);
  const seen = useRef(new Set([0]));
  const fact = explorerFacts[factIndex];

  const next = () => {
    const nextIndex = (factIndex + 1) % explorerFacts.length;
    seen.current.add(nextIndex);
    if (seen.current.size === explorerFacts.length) onDone();
    setFactIndex(nextIndex);
    speech.enterStage(`corner-fact-${nextIndex}`);
    void speak(explorerFacts[nextIndex].text);
  };

  return (
    <section className="fact-card" aria-live="polite">
      <div className="playground-heading">
        <span aria-hidden="true">💡</span>
        <span>
          Ciekawostka {factIndex + 1}/{explorerFacts.length}
        </span>
        <div className="fact-dots" aria-hidden="true">
          {explorerFacts.map((item, index) => (
            <span
              key={item.title}
              className={index === factIndex ? "is-active" : ""}
            />
          ))}
        </div>
      </div>
      <div className="fact-content" key={factIndex}>
        <span className="fact-emoji" aria-hidden="true">
          {fact.emoji}
        </span>
        <h2>{fact.title}</h2>
        <p>{fact.text}</p>
      </div>
      <button className="fact-next-button" type="button" onClick={next}>
        Następna ciekawostka <span aria-hidden="true">→</span>
      </button>
    </section>
  );
}

/* Zakładka 3: rozgrzewka. Pierwsze pytanie pochodzi ze starej wersji,
   kolejne rozwijają ten sam pomysł — krótko, z robotem, który reaguje. */
type WarmupQuestion = {
  question: string;
  options: { id: string; label: string }[];
  correctId: string;
  correct: string;
  wrong: string;
};

const warmupQuestions: WarmupQuestion[] = [
  {
    question: "Co pokazuje kolorowa mapa ciepła na zdjęciu?",
    options: [
      { id: "heatmap", label: "🔥 Miejsca, na które patrzyła AI" },
      { id: "temperature", label: "🌡️ Jak gorący jest przedmiot" },
    ],
    correctId: "heatmap",
    correct: "Brawo, mały detektywie! Kolory pokazują najważniejsze wskazówki dla sztucznej inteligencji. 🎉",
    wrong:
      "Prawie! Skaner to nie termometr — kolory pokazują uwagę sztucznej inteligencji! 🧭",
  },
  {
    question: "Z czego dla komputera składa się każde zdjęcie?",
    options: [
      { id: "pixels", label: "🔢 Z pikseli, czyli małych liczb" },
      { id: "paint", label: "🎨 Z prawdziwej farby plakatowej" },
    ],
    correctId: "pixels",
    correct: "Dokładnie tak! Obraz to dla komputera wielka siatka liczb opisujących kolory. 🧮",
    wrong:
      "Nie tym razem! Komputer nie używa farby — widzi zdjęcie jako tysiące kolorowych liczb. 🔢",
  },
  {
    question: "Czy sztuczna inteligencja zawsze ma 100% racji?",
    options: [
      { id: "no", label: "🕵️ Nie, czasem potrafi się pomylić" },
      { id: "yes", label: "💯 Tak, wie wszystko na świecie" },
    ],
    correctId: "no",
    correct: "Świetna odpowiedź! Nawet najmądrzejsza AI może się pomylić, dlatego zawsze warto ją sprawdzać. 🔎",
    wrong:
      "AI też popełnia błędy! Zgaduje na podstawie przykładów, więc człowiek powinien mieć na nią oko. 🙂",
  },
];

function WarmupQuiz({ onDone }: { onDone: () => void }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const item = warmupQuestions[questionIndex];
  const isCorrect = answer === item.correctId;
  const isLast = questionIndex === warmupQuestions.length - 1;
  const mood: MascotMood = isCorrect ? "happy" : "curious";

  const choose = (id: string) => {
    if (answer) return;
    setAnswer(id);
    if (id === item.correctId) {
      playSuccess();
    } else {
      playError();
    }
    void speak(
      id === item.correctId
        ? "Brawo! Świetna odpowiedź."
        : "Dobra próba. Sprawdź właściwą odpowiedź na ekranie.",
      `warmup-answer-${questionIndex}`,
      { replace: true },
    );
    if (id === item.correctId) {
      setScore((value) => value + 1);
      confetti({
        particleCount: 45,
        spread: 65,
        origin: { y: 0.72 },
        colors: ["#8bf4ff", "#ffe78a", "#ff8ad8"],
      });
    }
    if (isLast) onDone();
  };

  const next = () => {
    setQuestionIndex((questionIndex + 1) % warmupQuestions.length);
    speech.enterStage(
      `corner-quiz-${(questionIndex + 1) % warmupQuestions.length}`,
    );
    void speak(
      warmupQuestions[(questionIndex + 1) % warmupQuestions.length].question,
      "question",
      { replace: true },
    );
    if (isLast) setScore(0);
    setAnswer(null);
  };

  return (
    <section className="warmup-quiz" aria-labelledby="warmup-title">
      <div className="playground-heading">
        <span aria-hidden="true">🚀</span>
        <span>
          Pytanie {questionIndex + 1}/{warmupQuestions.length}
        </span>
        <div className="fact-dots" aria-hidden="true">
          {warmupQuestions.map((question, index) => (
            <span
              key={question.question}
              className={index === questionIndex ? "is-active" : ""}
            />
          ))}
        </div>
      </div>
      <h2 id="warmup-title">{item.question}</h2>
      <div className="warmup-options">
        {item.options.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => choose(option.id)}
            disabled={!!answer}
            className={
              answer === option.id
                ? isCorrect
                  ? "is-correct"
                  : "is-wrong"
                : answer && option.id === item.correctId
                  ? "is-correct"
                  : answer
                    ? "is-muted"
                    : ""
            }
          >
            {option.label}
          </button>
        ))}
      </div>
      {answer && (
        <div className="reaction-response" role="status">
          <Mascot
            mood={isLast && score === warmupQuestions.length ? "proud" : mood}
          />
          <p
            className={`warmup-feedback ${isCorrect ? "is-correct" : "is-wrong"}`}
          >
            {isCorrect ? item.correct : item.wrong}
            {isLast && (
              <small className="warmup-score">
                Wynik: {score}/{warmupQuestions.length} ⭐
              </small>
            )}
          </p>
        </div>
      )}
      {answer && (
        <button className="fact-next-button" type="button" onClick={next}>
          {isLast ? "Zagraj jeszcze raz" : "Następne pytanie"}{" "}
          <span aria-hidden="true">→</span>
        </button>
      )}
    </section>
  );
}

function SecretFactChallenge({ onSolved }: { onSolved: () => void }) {
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [openTiles, setOpenTiles] = useState<number[]>([]);
  const [wrongTries, setWrongTries] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);

  const puzzle = pixelPuzzles[puzzleIndex];
  // Every mistake buys one extra peek, so nobody gets stuck.
  const peekBudget = PIXEL_PEEKS + wrongTries.length;
  const peeksLeft = Math.max(0, peekBudget - openTiles.length);
  const allRevealed = solved || openTiles.length >= PIXEL_TILE_COUNT;

  const peekTile = (index: number) => {
    if (solved || openTiles.includes(index) || openTiles.length >= peekBudget)
      return;
    playPop();
    setOpenTiles([...openTiles, index]);
  };

  const answerPuzzle = (id: string) => {
    if (solved || wrongTries.includes(id)) return;
    if (id === puzzle.correctId) {
      playSuccess();
      setSolved(true);
      onSolved();
      confetti({
        particleCount: 48,
        spread: 72,
        origin: { y: 0.7 },
        colors: ["#8bf4ff", "#ffe78a", "#ff8ad8", "#76ffc8"],
      });
      void speak("Brawo! Odblokowałeś sekretną ciekawostkę.", "puzzle-solved", {
        replace: true,
      });
      return;
    }
    playError();
    setWrongTries([...wrongTries, id]);
    void speak(
      "Dobra próba. Odsłoń kolejne piksele i spróbuj jeszcze raz.",
      `puzzle-answer-${id}`,
      { replace: true },
    );
  };

  const nextPuzzle = () => {
    speech.enterStage(
      `corner-secret-${(puzzleIndex + 1) % pixelPuzzles.length}`,
    );
    void speak(
      "Kolejna zagadka. Odsłoń piksele i spróbuj rozpoznać przedmiot.",
      "question",
      { replace: true },
    );
    setPuzzleIndex((current) => (current + 1) % pixelPuzzles.length);
    setOpenTiles([]);
    setWrongTries([]);
    setSolved(false);
  };

  return (
    <section
      className="fact-card secret-fact-card"
      aria-labelledby="secret-fact-title"
    >
      <div className="playground-heading">
        <span aria-hidden="true">🔐</span>
        <span>Sekretna ciekawostka</span>
        <div
          className="fact-dots"
          aria-label={`Tajemnica ${puzzleIndex + 1} z ${pixelPuzzles.length}`}
        >
          {pixelPuzzles.map((item, index) => (
            <span
              key={item.correctId}
              className={index === puzzleIndex ? "is-active" : ""}
            />
          ))}
        </div>
      </div>
      <h2 id="secret-fact-title">Odsłoń piksele i zgadnij!</h2>
      <p className="secret-fact-hint">
        {solved
          ? "Robot jest z Ciebie dumny — oto nagroda!"
          : peeksLeft === 0
            ? "Podglądy się skończyły — czas zgadywać! 🎯"
            : `Masz ${peekLabel(peeksLeft)}. Klikaj kratki, a potem wybierz, co się pod nimi chowa.`}
      </p>

      <div className="pixel-board">
        <div className="pixel-scene">
          <span className="pixel-art" aria-hidden="true">
            {puzzle.emoji}
          </span>
          <div
            className="pixel-grid"
            role="group"
            aria-label="Siatka pikseli do odsłonięcia"
          >
            {Array.from({ length: PIXEL_TILE_COUNT }, (_, index) => {
              const isOpen = allRevealed || openTiles.includes(index);
              return (
                <button
                  key={index}
                  type="button"
                  className={isOpen ? "is-open" : ""}
                  onClick={() => peekTile(index)}
                  disabled={isOpen || solved || peeksLeft === 0}
                  aria-label={`Piksel ${index + 1}${isOpen ? ", odsłonięty" : ", zakryty"}`}
                >
                  ✦
                </button>
              );
            })}
          </div>
        </div>

        {!solved && (
          <div
            className="pixel-peeks"
            aria-label={`Podglądy: ${peeksLeft} z ${peekBudget}`}
          >
            {Array.from({ length: peekBudget }, (_, index) => (
              <span key={index} className={index < peeksLeft ? "is-lit" : ""} />
            ))}
          </div>
        )}
      </div>

      <div className="warmup-options">
        {puzzle.answers.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => answerPuzzle(option.id)}
            disabled={solved}
            className={
              solved && option.id === puzzle.correctId
                ? "is-correct"
                : wrongTries.includes(option.id)
                  ? "is-wrong"
                  : solved
                    ? "is-muted"
                    : ""
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      {!solved && wrongTries.length > 0 && (
        <p className="warmup-feedback is-wrong" role="status">
          Nie tym razem! Dostajesz jeszcze jeden podgląd — odsłoń piksel i
          spróbuj ponownie. 🔎
        </p>
      )}

      {solved && (
        <div className="secret-fact-reveal">
          <div className="reaction-response">
            <Mascot mood="proud" />
            <p className="reaction-reply">{puzzle.praise}</p>
          </div>
          <div className="fact-content">
            <span className="fact-emoji" aria-hidden="true">
              {puzzle.secret.emoji}
            </span>
            <h2>{puzzle.secret.title}</h2>
            <p>{puzzle.secret.text}</p>
          </div>
          <button
            className="fact-next-button"
            type="button"
            onClick={nextPuzzle}
          >
            Kolejna tajemnica <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </section>
  );
}

type CornerTab = "lessons" | "facts" | "quiz" | "secret";

const cornerTabs: { id: CornerTab; emoji: string; label: string }[] = [
  { id: "lessons", emoji: "🔭", label: "Jak działa AI" },
  { id: "facts", emoji: "💡", label: "Ciekawostki" },
  { id: "quiz", emoji: "🚀", label: "Rozgrzewka" },
  { id: "secret", emoji: "🔐", label: "Zagadka pikseli" },
];

export function ExplorerCorner() {
  const [activeTab, setActiveTab] = useState<CornerTab>("lessons");
  const [badges, setBadges] = useState<CornerTab[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const earnBadge = (tab: CornerTab) => {
    playMagic();
    setBadges((current) =>
      current.includes(tab) ? current : [...current, tab],
    );
  };
  const selectTab = (tab: CornerTab) => {
    if (tab !== activeTab) {
      speech.enterStage(`corner-${tab}`);
      if (tab === "quiz") void speak(warmupQuestions[0].question, "question");
    }
    setActiveTab(tab);
  };

  // Strzałki przełączają zakładki (wzorzec WAI-ARIA „tabs”).
  const onTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const delta =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    event.preventDefault();
    const nextIndex = (index + delta + cornerTabs.length) % cornerTabs.length;
    selectTab(cornerTabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  const panels: Record<CornerTab, ReactNode> = {
    lessons: <HowAiWorks />,
    facts: <FactCarousel onDone={() => earnBadge("facts")} />,
    quiz: <WarmupQuiz onDone={() => earnBadge("quiz")} />,
    secret: <SecretFactChallenge onSolved={() => earnBadge("secret")} />,
  };

  const gameBadges = badges.length;

  return (
    <section className="explorer-corner" aria-label="Kącik małego odkrywcy">
      <div className="corner-header">
        <div
          className="corner-tabs"
          role="tablist"
          aria-label="Zabawy przed misją"
        >
          {cornerTabs.map((tab, index) => (
            <button
              key={tab.id}
              ref={(element) => {
                tabRefs.current[index] = element;
              }}
              id={`corner-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`corner-panel-${tab.id}`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              className={`corner-tab ${activeTab === tab.id ? "is-active" : ""} ${badges.includes(tab.id) ? "is-done" : ""}`}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span className="corner-tab-emoji" aria-hidden="true">
                {tab.emoji}
              </span>
              <span>{tab.label}</span>
              {badges.includes(tab.id) && (
                <span className="corner-tab-badge" aria-label="ukończone">
                  ★
                </span>
              )}
            </button>
          ))}
        </div>
        <p className="corner-badges" aria-live="polite">
          Odznaki: <strong>{gameBadges}/3</strong> {"⭐".repeat(gameBadges)}
        </p>
      </div>
      {/* Wszystkie panele leżą w jednej komórce siatki: wysokość nie skacze
          przy przełączaniu, a stan gier zostaje zachowany. */}
      <div className="corner-panels">
        {cornerTabs.map((tab) => (
          <div
            key={tab.id}
            id={`corner-panel-${tab.id}`}
            role="tabpanel"
            aria-labelledby={`corner-tab-${tab.id}`}
            className={`corner-panel ${activeTab === tab.id ? "is-active" : ""}`}
            inert={activeTab !== tab.id}
            aria-hidden={activeTab !== tab.id}
          >
            {panels[tab.id]}
          </div>
        ))}
      </div>
    </section>
  );
}
