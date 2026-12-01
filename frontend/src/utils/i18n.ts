// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { createContext, useContext } from "react";
import type { ScanStage, ScreenMode } from "../types/scanner.ts";
import {
  missionSteps as plMissionSteps,
  scienceFacts as plScienceFacts,
  stageCopy as plStageCopy,
  stageMessages as plStageMessages,
  stageSubtitle as plStageSubtitle,
  stageTransitions as plStageTransitions,
  ttsLines as plTtsLines,
} from "../constants/scanner.ts";

export type Language = "pl" | "en";

const enStageMessages: Record<ScanStage, string> = {
  idle: "Waking up..",
  waiting: "Place an object on the scanner! 🧭",
  object_detected: "Object detected! 🎯",
  prediction: "🤖 Guess what AI will see!",
  scanning: "Scanning your find! 🖼️",
  yolo_result: "Object recognized! 🔎",
  heatmap_quiz: "What will the AI heatmap reveal?",
  gradcam_result: "Decision explained 🌐",
  activation_grid: "Activating neurons! 🧠",
  gemini_result: "Creating Explorer Card!",
  card_result: "Wow! New discovery! 🏆",
  error: "Oops! Something went wrong ⚠️",
};

const enStageCopy: Record<ScreenMode, string> = {
  start:
    "Welcome to the Silesian Science Festival! 👋 See step by step how artificial intelligence analyzes an image: from single pixels all the way to smart reasoning.",
  prepare: "",
  scanning: "",
  analysis: "",
  card:
    "All done! Generative AI created a unique Explorer Card. Enter your nickname and join the leaderboard!",
  error: "Analysis error occurred. Please ask the science booth assistant for help.",
};

const enStageSubtitle: Partial<Record<ScanStage, string>> = {
  object_detected: "",
  prediction: "",
  activation_grid: "",
  yolo_result: "",
  heatmap_quiz: "",
  gradcam_result: "",
  gemini_result: "",
};

const enTtsLines: Partial<Record<ScanStage, string>> = {
  idle: "Welcome, young explorer! Get ready for a science mission with artificial intelligence.",
  waiting: "",
  object_detected: "Hold the object steady. I will take a photo in a moment.",
  prediction: "Photo ready! What do you think our scanner will see? Pick or type your guess.",
  scanning: "Interesting guess. Let us check what artificial intelligence sees. Starting image analysis.",
  yolo_result: "Detection complete! Let us see how the model interpreted this shape and whether it can make mistakes.",
  heatmap_quiz: "Now a riddle. What will the colors on the so-called heatmap show?",
  gradcam_result: "Colors highlight the most important spots on the photo. Slide to both ends and compare the views.",
  activation_grid: "Information flows through successive neural network layers. Watch the signal travel from pixels to recognition.",
  gemini_result: "",
  card_result: "Your Explorer Card is ready! Check out the summary and enter your explorer nickname for the ranking.",
  error: "Oops, the analysis failed. Let us try scanning one more time.",
};

const enMissionSteps = [
  { label: "Scanning Your Find", hint: "Feature Extract (CNN)", emoji: "🔎" },
  { label: "Object Recognition", hint: "Detection & Classifying (YOLO)", emoji: "🎯" },
  { label: "AI Heatmap", hint: "Decision Explaining (Grad-CAM)", emoji: "🔥" },
  { label: "Neuron Activation", hint: "Neural Network Layer Processing", emoji: "🧠" },
  { label: "Explorer Card", hint: "Generative Story AI (LLM)", emoji: "✨" },
] as const;

const enStageTransitions: Partial<
  Record<ScanStage, { emoji: string; label: string; kidLine: string }>
> = {
  prediction: {
    emoji: "🤖",
    label: "Research Hypothesis",
    kidLine: "Think about what artificial intelligence will detect..",
  },
  scanning: {
    emoji: "🔎",
    label: "Scanning Your Find",
    kidLine: "Artificial intelligence is starting the analysis!",
  },
  yolo_result: {
    emoji: "🎯",
    label: "Object Recognition",
    kidLine: "The object detection model brought back results!",
  },
  heatmap_quiz: {
    emoji: "🔥",
    label: "Attention Map Quiz",
    kidLine: "Guess which features caught the model's attention!",
  },
  gradcam_result: {
    emoji: "🔥",
    label: "AI Heatmap",
    kidLine: "Explaining the model's decision in practice!",
  },
  activation_grid: {
    emoji: "🧠",
    label: "Neuron Activation",
    kidLine: "Signals flow through layers of the artificial brain!",
  },
  gemini_result: {
    emoji: "✨",
    label: "Explorer Card",
    kidLine: "Artificial intelligence is writing a cosmic log entry!",
  },
  card_result: {
    emoji: "🏆",
    label: "Card Ready!",
    kidLine: "Awesome scientific work!",
  },
};

const enScienceFacts: Partial<
  Record<ScanStage, { emoji: string; title: string; body: string }>
> = {
  waiting: {
    emoji: "👁️",
    title: "AI Eyes (Computer Vision)",
    body: "The camera captures video frames live. A motion algorithm compares frames and spots when a new object appears.",
  },
  object_detected: {
    emoji: "📸",
    title: "Object in Frame! 📸",
    body: "The scanner sees your item! Hold it steady for a moment so the camera can snap a sharp photo for analysis.",
  },
  prediction: {
    emoji: "🤖",
    title: "Your Research Hypothesis",
    body: "You state a hypothesis before seeing the result. Artificial intelligence analyzes pixels independently of your choice!",
  },
  scanning: {
    emoji: "🔎",
    title: "Feature Map",
    body: "A small window slides across every pixel of the picture, recording visual clues and turning them into numbers for the computer.",
  },
  activation_grid: {
    emoji: "🧠",
    title: "Artificial Brain",
    body: "AI neurons are tiny digital helpers working together to teach the computer how to understand what it sees in the image.",
  },
  yolo_result: {
    emoji: "🟩",
    title: "Shape Recognition",
    body: "Artificial intelligence searches millions of learned patterns in a flash to match the shape to familiar objects!",
  },
  heatmap_quiz: {
    emoji: "🔥",
    title: "AI Heatmap",
    body: "Colors on the photo reveal which regions artificial intelligence paid the most attention to before deciding.",
  },
  gradcam_result: {
    emoji: "🔥",
    title: "Heatmap (AI Focus) 🔥",
    body: "Warmer colors highlight the exact spots artificial intelligence focused on most while making its decision!",
  },
  gemini_result: {
    emoji: "✨",
    title: "Generative Language Models",
    body: "A large language model (LLM) combines detection results with its knowledge base to craft a story and assign attributes.",
  },
  card_result: {
    emoji: "🏆",
    title: "Experiment Complete!",
    body: "Your object joins the explorer database! Every scan is a hands-on lesson in how artificial intelligence works.",
  },
};

export const translations = {
  pl: {
    lang: "pl" as Language,
    stageMessages: plStageMessages,
    stageCopy: plStageCopy,
    stageSubtitle: plStageSubtitle,
    ttsLines: plTtsLines,
    missionSteps: plMissionSteps,
    stageTransitions: plStageTransitions,
    scienceFacts: plScienceFacts,
    modelNames: {
      yolov8: "Księżycowy Zwiadowca",
      yolo11: "Gwiezdny Odkrywca",
      yolox_tiny: "☄️ Kosmiczny Łowca",
    } as Record<string, string>,
    ui: {
      headerLogoAlt: "Logo Uniwersytetu Śląskiego",
      headerBrand: "UNIWERSYTET ŚLĄSKI 2026 - PROJEKT SKANER AI",
      headerRanking: "🏆 Ranking Odkrywców",
      headerBackToScanner: "🚀 Wróć do skanera",
      langGroupLabel: "Wybór języka interfejsu",
      startKicker: "Skaner AI · Festiwal Nauki",
      startTitle: "Kosmiczna misja małych odkrywców",
      missionPlanAria: "Plan misji",
      missionPlan1: "01 · Zrób obserwację",
      missionPlan2: "02 · Poznaj AI",
      missionPlan3: "03 · Odkryj artefakt",
      startMissionBtn: "Start misji",
      viewRankingBtn: "🏆 Zobacz Ranking",
      serverConnecting: "Łączenie…",
      serverConnected: "Połączono z serwerem",
      serverDisconnected: "Brak połączenia z serwerem",
      highFiveBtn: "👋 Przybij piątkę!",
      highFiveLines: [
        "Piątka! 👋 Miło Cię widzieć, odkrywco!",
        "Juhu! Gotowy na kosmiczną misję? 🚀",
        "Ale masz moc! Kładziesz coś na skanerze? 🛰️",
        "Jeszcze raz! Uwielbiam przybijać piątki. ✨",
      ],
      tipAria: "Wskazówka od robota",
      didYouKnow: "CZY WIEDZIAŁEŚ?",
      autoCaptureSoon:
        "Skaner zaraz automatycznie wykona zdjęcie i rozpocznie analizę.",
      featureHandoffTts: "Cechy wędrują dalej przez sieć. Świetnie!",
      deepNeuralNet: "Głęboka Sieć Neuronowa",
      deepNeuralSub: "Proste cechy → kolejne warstwy → rozpoznanie",
      nnLine1:
        "Punkty reprezentują sztuczne neurony, a linie to wagi połączeń synaptycznych.",
      nnLine2:
        "Warstwy splotowe i gęste przekazują sygnał aż do wyliczenia decyzji klasyfikatora.",
      creatingCard: "Tworzę Kartę Odkrywcy...",
      missionRailAria: "Etapy misji",
      missionDoneTitle: "Misja zakończona!",
      missionDoneSub: "Świetna robota, odkrywco.",
      stagePrefix: "Etap",
      stageZeroWaiting: "Etap 0 · 👁️ Oczekuję na przedmiot",
      featureMapLabel: "Mapa Cech",
      seeFullFeatureMap: "Dalej — zobacz pełną mapę cech",
      backToScanDesc: "Wróć do opisu skanowania",
      nextQuestionBtn: "Dalej — pytanie",
      scannerModelLabel: "Model Skanera",
      manualActionLabel: "Akcja ręczna",
      takePhotoBtn: "Zrób zdjęcie",
      runScannerBtn: "Uruchom Skaner AI",
      predictionLabel: "Jak myślisz, co widzi sztuczna inteligencja?",
      predictionQuickHint:
        "Wybierz jeden z popularnych obiektów lub wpisz własny:",
      predictionQuickAria: "Szybki wybór obiektu",
      predictionPlaceholder: "lub wpisz ręcznie np. myszka, telefon, pilot...",
      predictionSubmitBtn: "Sprawdźmy! 🚀",
      detectedArtifactsKicker: "🎯 Rozpoznane Artefakty",
      yourGuessPrefix: "Twój typ:",
      heatmapQuizAria: "Pytanie o mapę cieplną AI",
      cardMissionDoneKicker: "Misja zakończona 🏆",
      cardClassPrefix: "Klasa:",
      cardMagicPowerLabel: "Magiczna moc",
      cardDescLabel: "Opis",
      nextSaveDiscoveryBtn: "Dalej — zapisz odkrycie",
      backToCardBtn: "Wróć do Karty Odkrywcy",
      explorerRewardKicker: "🏆 Nagroda Odkrywcy!",
      savePromptLabel:
        "Zapisz swoje znalezisko w dzienniku pokładowym i wejdź do rankingu!",
      xpSummaryAria: "Podsumowanie punktów XP",
      xpCardPrefix: "Karta:",
      xpBonusPrefix: "Bonus:",
      xpTotalPrefix: "Razem:",
      randomNicknameBtn: "🎲 Losuj ksywkę badacza",
      nicknamePlaceholder: "lub wpisz swój pseudonim...",
      confirmLeaderboardBtn:
        "🚀 Potwierdź wpis do Dziennika i wejdź do Rankingu",
      skipAndScanBtn: "Pomiń i skanuj dalej",
      cosmicPromotionKicker: "🌟 Kosmiczny Awans!",
      rankJumpPrefix: "Wskakujesz na",
      rankJumpSuffix: "miejsce w rankingu kosmicznym!",
      rankingNextPrompt:
        "🧭 Twoje zdjęcie i karta są już na tablicy rekordów! Co chcesz zrobić teraz?",
      seeTreasureInRankingBtn: "🏆 Zobacz swój skarb w Rankingu!",
      scanNextTreasureBtn: "🚀 Skanuj kolejny skarb!",
      nextScanCountdownPrefix: "⏱️ Następny skan za",
      emptyScanKicker: "Skan Zakończony 🕵️",
      emptyAreaTitle: "Pusty Obszar",
      emptyAreaClass: "Klasa: Zwykły",
      emptyAreaStoryLabel: "Opowieść",
      emptyAreaDesc:
        "Mózg maszyny niczego tu nie rozpoznał. Spróbuj położyć obiekt wyraźniej na środku lub popraw oświetlenie, by pomóc AI dostrzec kształty!",
      tryAgainBtn: "Spróbuj ponownie",
      viewExplorerRankingBtn: "🏆 Zobacz Ranking Odkrywców",
      missionAbortedTitle: "Misja przerwana",
      capturedImgAlt: "Zdjęcie skarbu w skanerze",
      gradcamOverlayCaption: "🔥 Mapa ciepła Grad-CAM — tu AI patrzyło!",
      gradcamImgAlt: "Heatmapa Grad-CAM",
    },
    scanner: {
      defaultAuthor: "Odkrywca",
      heatmapQuizOptions: [
        {
          id: "important-areas",
          label: "🔥 Obszary obrazu, które najbardziej wpłynęły na decyzję AI",
        },
        {
          id: "cold-object",
          label: "❄️ Fizyczną temperaturę powierzchni przedmiotu",
        },
        { id: "object-weight", label: "⚖️ Masę i wagę zeskanowanego obiektu" },
        { id: "xp-points", label: "⭐ Punkty bonusowe dla gracza" },
      ],
      predictionSuggestions: [
        { id: "telefon", label: "📱 Telefon" },
        { id: "butelka", label: "🍾 Butelka" },
        { id: "kubek", label: "☕ Kubek" },
        { id: "myszka", label: "🖱️ Myszka" },
        { id: "pilot", label: "🎮 Pilot" },
        { id: "książka", label: "📚 Książka" },
        { id: "klawiatura", label: "⌨️ Klawiatura" },
        { id: "zegar", label: "⌚ Zegarek" },
      ],
      scientificNicknames: [
        "Odkrywca ŚFN",
        "Profesor Pixel",
        "Badacz Neuronów",
        "Cyfrowy Mistrz",
        "Mistrz Algorytmów",
        "Młody Naukowiec",
        "Kosmiczny Inżynier",
        "Eksplorator AI",
      ],
      nicknamePresets: [
        "🚀 Odkrywca ŚFN",
        "🧠 Badacz AI",
        "🔬 Młody Naukowiec",
      ],
      waitPredictionDetail:
        "Wpisz swój kosmiczny typ. AI analizuje zdjęcie samodzielnie!",
      predFeedbackCorrect: "🎉 Super! AI też to zobaczyło! +25 XP",
      predFeedbackIncorrect: "🤖 AI zobaczyło coś innego!",
      predFeedbackUnknown: "✨ Zobaczmy, co odkryło AI!",
      waitHeatmapDetail:
        "Kolorowa mapa pokaże, na co patrzyła AI podczas decyzji.",
      heatmapFeedbackCorrect:
        "🎉 Tak! Mapa pokazuje ważne miejsca obrazu. +25 XP",
      heatmapFeedbackWrong:
        "✨ Blisko! Mapa pokazuje miejsca ważne dla decyzji AI.",
      heatmapTtsCorrect: "Świetna odpowiedź.",
      heatmapTtsWrong: "Dobra próba.",
      fallbackArtifactName: "Tajemniczy Artefakt",
      fallbackRarity: "Zwykły",
      fallbackDescription: "Brak opisu",
      cameraErrorDetail:
        "Nie udało się uruchomić kamery. Sprawdź uprawnienia przeglądarki.",
      yoloTtsCorrectPrefix: "Brawo! Świetny typ. ",
      yoloTtsIncorrectPrefix: "Dobra próba. Sprawdźmy wynik. ",
      yoloTtsNeutralPrefix: "Sprawdźmy wynik. ",
      yoloTtsRecognized: (translated: string) =>
        `Sztuczna inteligencja rozpoznała: ${translated}. Jak myślisz, czy skaner zawsze ma rację?`,
      yoloTtsUncertain:
        "Model nie jest pewien, co znajduje się na zdjęciu. To też może się zdarzyć. Czy model zawsze ma rację?",
      gradcamUnavailableTts:
        "Tym razem mapa ciepła nie jest dostępna. Za chwilę przejdziemy dalej.",
      transitionGradcamTts: "Mamy wynik. Teraz sprawdźmy mapę ciepła.",
      transitionActivationWithMapTts:
        "Świetnie! Znalazłeś ważne cechy obrazu. Zobaczmy teraz, jak informacja wędruje dalej przez sieć.",
      transitionActivationNoMapTts:
        "Zobaczmy teraz, jak informacja wędruje przez kolejne warstwy sieci.",
      transitionGeminiTts:
        "Analiza prawie zakończona. Został jeszcze jeden krok. Odróżnij fakt od fantazji.",
      missionCompleteTts:
        "Brawo! Misja zakończona. Możesz sprawdzić ranking albo rozpocząć kolejną misję.",
      missionStartTts:
        "Witaj, młody odkrywco! Misja rozpoczęta. Przygotuj przedmiot do skanowania.",
      autoCaptureDetail:
        "Poczekaj na analizę... Sztuczna Inteligencja właśnie bada Twój artefakt!",
      manualCaptureDetail: "Obiekt został zeskanowany!",
      takePhotoFirstAlert: "Najpierw zrób zdjęcie skarbu",
      scanningStartDetail:
        "Rozpoczęliśmy analizę. Wybrany przez ciebie model skanera sprawdza zdjęcie.",
      detectHttpError: (status: number) =>
        `Analiza zdjęcia zakończyła się błędem HTTP ${status}.`,
      detectMissingListError: "Odpowiedź skanera nie zawiera listy detekcji.",
      analysisWaitDetail:
        "Analiza nadal trwa. Możesz rozwiązać zadanie i spokojnie poczekać na wynik.",
      analysisWaitTts:
        "Jeszcze chwila. Trwa analiza zdjęcia i przygotowanie historii twojego artefaktu.",
      noScanResultError: "Brak wyniku skanowania.",
      yoloStageDetail: "Jak Sztuczna Inteligencja rozpoznaje twoje znalezisko?",
      gradcamStageDetailOk: "Czym jest mapa ciepła? 🔥",
      gradcamStageDetailSkip: "Skaner nie mógł utworzyć mapy ciepła..",
      activationStageDetail: "Jak Sztuczna Inteligencja myśli? 💡",
      geminiStageDetail: "Jak modele językowe generują tekst?",
      artifactErrorPrefix: "Ups!",
      scanFailedPrefix: "Nie udało się ukończyć analizy:",
      scanFailedGeneric: "Nie udało się ukończyć analizy zdjęcia.",
      dontTouchCountdown: (sec: number) =>
        `Nie dotykaj znaleziska — zdjęcie za ${sec}s ⏳`,
      motionWaitingDetail:
        "Sztuczna inteligencja sama wykryje przedmiot położony na skanerze!",
    },
    authors: {
      button: "Autorzy i licencja",
      heading: "Autorzy i licencja",
      close: "Zamknij",
      p1: "Autorzy projektu Skaner AI: Natalia Balicka, Jakub Adamczyk, Zuzanna Jasiak.",
      p2: "Copyright © 2026 autorzy, w zakresie ich wkładu w projekt.",
      p3: "Kod projektu: GNU AGPL-3.0 z dodatkowym wymogiem zachowania informacji o autorach na podstawie punktu 7(b). Program jest udostępniany bez gwarancji, w zakresie dopuszczonym przez prawo.",
      p4: "Możesz kopiować, modyfikować i rozpowszechniać kod zgodnie z licencją. Biblioteki, modele, logo i pozostałe cudze zasoby zachowują własne prawa i warunki.",
      licenseLink: "Pełny tekst AGPL-3.0 (nowa karta)",
      repoLink: "Repozytorium kodu źródłowego (nowa karta)",
      noticeSummary: "Warunki zachowania autorstwa — NOTICE",
    },
    challenge: {
      stages: {
        scanning: {
          title: "Znajdź kosmiczną krawędź",
          instruction: "Wskaż jasną, pionową linię po środku:",
          explanation:
            "Taką prostą cechę może wykrywać filtr. Wiele cech pomaga później rozpoznawać kształty.",
          hint: "Pionowa linia biegnie z góry do dołu — odszukaj trzy jasne piksele ułożone w środkowej kolumnie.",
        },
        activation_grid: {
          title: "Przepływ informacji w sieci neuronowej",
          instruction:
            "Uruchom warstwy po kolei: piksele → cechy → rozpoznanie. Dotknij trzech stacji!",
          explanation:
            "Warstwy sieci przekazują informacje dalej: sztuczne neurony sumują swoje głosy i wspólnie podejmują decyzję!",
          hint: "Rozpocznij od warstwy wejściowej (piksele), przejdź przez warstwę ukrytą (cechy), aż do decyzji modelu.",
        },
        gemini_result: {
          title: "Fakt czy halucynacja?",
          instruction:
            "Który element opisu jest zmyśloną fantazją (halucynacją AI), a nie prawdziwą obserwacją z kamery?",
          explanation:
            "Gdy sztuczna inteligencja zmyśla rzeczy, których nie ma na zdjęciu, nazywamy to halucynacją! Dlatego warto sprawdzać odpowiedzi AI.",
          hint: "Odróżnij to, co zmierzyła kamera i model detekcji, od wymyślonych cech fantastycznych.",
        },
        yolo_result: {
          title: "Weryfikacja pewności modelu",
          instruction:
            "Sprawdź wynik detekcji. Czy wysoki wskaźnik pewności modelu (np. 90%) gwarantuje bezbłędne rozpoznanie?",
          explanation:
            "Nawet gdy sztuczna inteligencja podaje wysoki procent pewności, może się pomylić! Dlatego człowiek zawsze sprawdza jej odpowiedzi.",
          hint: "Pomyśl o nietypowym oświetleniu lub podobnych przedmiotach — czy model może być pewny błędnej odpowiedzi?",
        },
        gradcam_result: {
          title: "Odkryj mapę ciepła",
          instruction: "Co oznaczają cieplejsze barwy?",
          explanation:
            "Ciepłe barwy (czerwienie i żółcie) wskazują najważniejsze miejsca na zdjęciu — to one zaważyły na decyzji sztucznej inteligencji.",
          hint: "Mapa nie mierzy temperatury fizycznej przedmiotu — kolory obrazują matematyczną wagę uwagi algorytmu.",
        },
      },
      buildInstruction:
        "Zapal piksele, aby zbudować pionową linię pośrodku. Potem sprawdź swój wzór — tak odkrywamy proste cechy obrazu!",
      ttsCorrectActivation:
        "Brawo! Przeszedłeś przez kolejne etapy przetwarzania informacji.",
      ttsCorrectDefault: "Brawo! Świetna odpowiedź.",
      ttsRetry: "Dobra próba. Sprawdź podpowiedź i spróbuj ponownie.",
      taskCounter: (cur: number, total: number) => `Zadanie ${cur} z ${total}`,
      replayInstructionAria: "Odsłuchaj ponownie instrukcję",
      replayInstructionTitle: "Odsłuchaj instrukcję",
      showHintAria: "Pokaż i przeczytaj podpowiedź",
      showHintTitle: "Podpowiedź",
      missionBonusLabel: "Bonus misji:",
      progressAria: "Postęp zadań naukowych",
      taskIndexAria: (idx: number) => `Zadanie ${idx}`,
      yourTurnKicker: "Twoja kolej, odkrywco",
      pixelModeGroupAria: "Sposób wykonania zadania",
      findPatternBtn: "🔎 Znajdź wzór",
      buildPatternBtn: "✦ Zbuduj własny wzór",
      choosePatternGroupAria: "Wybierz wzór pikseli",
      patternLabel: (idx: number) => `Wzór ${idx}`,
      patternSrLabels: ["Pozioma linia", "Pionowa linia", "Ukośna linia"],
      drawGridAria: "Narysuj linię: siatka trzy na trzy",
      pixelCellAria: (row: number, col: number) =>
        `Piksel: wiersz ${row}, kolumna ${col}`,
      litPixelsLabel: (count: number) => `Włączone piksele: ${count} / 9`,
      checkPatternBtn: "Sprawdź mój wzór",
      clearPixelsBtn: "Wyczyść piksele",
      activateLayersAria: "Uruchom warstwy po kolei",
      stationLabels: ["Piksele", "Cechy", "Rozpoznanie"],
      nextStationTts: (station: string) => `Teraz uruchom stację: ${station}.`,
      nextStationHint: (station: string) =>
        `Sygnał dotarł! Teraz uruchom stację: ${station}.`,
      wrongStationHint: (station: string) =>
        `Najpierw uruchom stację: ${station}.`,
      storyBadge: "✨ Twoje zadanie: wskaż halucynację AI",
      storyGroupAria: "Wskaż fantastyczną opowieść",
      storyOptions: [
        "Aparat zrobił zdjęcie przedmiotu.",
        "Artefakt otwiera portale do innej galaktyki.",
      ],
      storyIndicators: ["📷 Prawda:", "🪐 Halucynacja:"],
      yoloPhotoAlt: "Twoje zdjęcie użyte do rozpoznania",
      currentScanLabel: "Wynik bieżącego skanu",
      noConfidentDetection: "Brak pewnego rozpoznania",
      statisticalConfidenceSub: "Statystyczna pewność modelu.",
      yoloBadge: "🎯 Twoje zadanie: wybierz odpowiedź",
      yoloGroupAria: "Czy AI może się mylić?",
      yoloOptions: [
        "Nie. Wysoki wynik oznacza, że model nigdy się nie myli.",
        "Tak. Nawet pewny siebie model może się pomylić.",
      ],
      origPhotoAlt: "Oryginalne zdjęcie twojego przedmiotu",
      heatmapPhotoAlt: "Mapa ciepła dla tego samego zdjęcia",
      captionPhoto: "Twoje zdjęcie",
      captionHeatmap: "Mapa ciepła",
      btnPhoto: "📷 Zdjęcie",
      sliderSrLabel: "Widoczność mapy ciepła w procentach",
      sliderAriaText: (val: number) => `${val}% mapy ciepła`,
      btnMap: "🌈 Mapa",
      gradcamBadge: "🔥 Twoje zadanie: co pokazują barwy?",
      gradcamGroupAria: "Co przedstawiają kolory?",
      gradcamOptions: [
        "Pokazują fizyczną temperaturę badanego przedmiotu.",
        "Wskazują najważniejsze miejsca, na które patrzyła sztuczna inteligencja.",
      ],
      solvedSuccessTitle: "✦ Kosmicznie! Zadanie wykonane!",
      solvedRetryTitle: "Jeszcze jedna próba? Dasz radę!",
      flyOnBtn: "Leć dalej →",
      retryBtn: "Spróbuję jeszcze raz ↻",
      continueBtn: "Przejdź dalej →",
      skipTaskBtn: "Pomiń zadanie →",
    },
    corner: {
      sectionAria: "Kącik małego odkrywcy",
      tablistAria: "Zabawy przed misją",
      completedAria: "ukończone",
      badgesLabel: "Odznaki:",
      tabs: [
        { id: "lessons" as const, emoji: "🔭", label: "Jak działa AI" },
        { id: "facts" as const, emoji: "💡", label: "Ciekawostki" },
        { id: "quiz" as const, emoji: "🚀", label: "Rozgrzewka" },
        { id: "secret" as const, emoji: "🔐", label: "Zagadka pikseli" },
      ],
      stepDotsAria: (cur: number, total: number) => `Krok ${cur} z ${total}`,
      startOverBtn: "Od początku",
      nextStepBtn: "Następny krok",
      factCounter: (cur: number, total: number) => `Ciekawostka ${cur}/${total}`,
      nextFactBtn: "Następna ciekawostka",
      explorerFacts: [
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
      ],
      questionCounter: (cur: number, total: number) => `Pytanie ${cur}/${total}`,
      warmupTtsCorrect: "Brawo! Świetna odpowiedź.",
      warmupTtsWrong: "Dobra próba. Sprawdź właściwą odpowiedź na ekranie.",
      warmupScoreLabel: (score: number, total: number) =>
        `Wynik: ${score}/${total} ⭐`,
      playAgainBtn: "Zagraj jeszcze raz",
      nextQuestionBtn: "Następne pytanie",
      warmupQuestions: [
        {
          question: "Co pokazuje kolorowa mapa ciepła na zdjęciu?",
          options: [
            { id: "heatmap", label: "🔥 Miejsca, na które patrzyła AI" },
            { id: "temperature", label: "🌡️ Jak gorący jest przedmiot" },
          ],
          correctId: "heatmap",
          correct:
            "Brawo, mały detektywie! Kolory pokazują najważniejsze wskazówki dla sztucznej inteligencji. 🎉",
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
          correct:
            "Dokładnie tak! Obraz to dla komputera wielka siatka liczb opisujących kolory. 🧮",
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
          correct:
            "Świetna odpowiedź! Nawet najmądrzejsza AI może się pomylić, dlatego zawsze warto ją sprawdzać. 🔎",
          wrong:
            "AI też popełnia błędy! Zgaduje na podstawie przykładów, więc człowiek powinien mieć na nią oko. 🙂",
        },
      ],
      secretHeading: "Sekretna ciekawostka",
      secretDotsAria: (cur: number, total: number) =>
        `Tajemnica ${cur} z ${total}`,
      secretTitle: "Odsłoń piksele i zgadnij!",
      secretSolvedHint: "Robot jest z Ciebie dumny — oto nagroda!",
      secretNoPeeksHint: "Podglądy się skończyły — czas zgadywać! 🎯",
      secretPeeksHint: (peeks: number) => {
        const label =
          peeks === 1
            ? "1 podgląd"
            : peeks >= 2 && peeks <= 4
              ? `${peeks} podglądy`
              : `${peeks} podglądów`;
        return `Masz ${label}. Klikaj kratki, a potem wybierz, co się pod nimi chowa.`;
      },
      pixelGridAria: "Siatka pikseli do odsłonięcia",
      pixelTileAria: (idx: number, isOpen: boolean) =>
        `Piksel ${idx}${isOpen ? ", odsłonięty" : ", zakryty"}`,
      peeksLeftAria: (left: number, budget: number) =>
        `Podglądy: ${left} z ${budget}`,
      wrongTryHint:
        "Nie tym razem! Dostajesz jeszcze jeden podgląd — odsłoń piksel i spróbuj ponownie. 🔎",
      puzzleSolvedTts: "Brawo! Odblokowałeś sekretną ciekawostkę.",
      puzzleRetryTts:
        "Dobra próba. Odsłoń kolejne piksele i spróbuj jeszcze raz.",
      nextPuzzleTts:
        "Kolejna zagadka. Odsłoń piksele i spróbuj rozpoznać przedmiot.",
      nextMysteryBtn: "Kolejna tajemnica",
      pixelPuzzles: [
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
      ],
    },
    leaderboard: {
      locale: "pl-PL",
      heroTitle: "🏆 Ranking Odkrywców",
      heroLeadBefore:
        "Tutaj trafiają wszystkie zeskanowane skarby i Karty Odkrywców! ",
      heroLeadStrong: "Kliknij dowolną kartę poniżej",
      heroLeadAfter:
        ", aby zobaczyć jej zdjęcie oraz opis, albo wróć do skanera i zbadaj własny przedmiot!",
      discoveredLabel: "Odkrytych skarbów",
      scanNewBtn: "🚀 Skanuj nowy przedmiot!",
      emptyTitle: "Tablica rekordów czeka na pierwszego odkrywcę!",
      emptyCopy:
        "Jeszcze nikt nie zapisał swojego znaleziska. Wróć do skanera, połóż ciekawy przedmiot pod kamerą i zajmij pierwsze miejsce na podium!",
      startFirstScanBtn: "🚀 Rozpocznij pierwsze skanowanie!",
      gridAria: "Ranking Odkrywców",
      podiumTitle: "👑 Podium Najlepszych Odkrywców",
      podiumSub:
        "Trzy najwyżej punktowane odkrycia. Dotknij karty, aby przeczytać jej historię!",
      userHighlightBanner: "🎯 Twój zeskanowany skarb!",
      newBadge: "🌟 Nowe!",
      noPhoto: "Brak zdjęcia",
      explorerPrefix: "Odkrywca:",
      anonymousExplorer: "Anonim",
      clickCardHint: "🔍 Kliknij, aby otworzyć kartę",
      galleryTitle: (count: number) =>
        `🌌 Galeria Wszystkich Znalezisk (${count})`,
      gallerySub: "Wszystkie przedmioty zbadane przez uczestników festiwalu:",
      bottomCtaTitle: "Chcesz zdobyć więcej punktów i trafić na podium?",
      bottomCtaCopy:
        "Wróć do skanera, wybierz nowy przedmiot i sprawdź, jak rozpozna go sztuczna inteligencja!",
      bottomCtaBtn: "🚀 Wróć do skanera i badaj dalej!",
      modalAria: "Szczegóły kosmicznego znaleziska",
      modalCloseAria: "Zamknij kartę znaleziska",
      modalExplorerHeading: "Odkrywca",
      modalPowerHeading: "Magiczna moc",
      modalStoryHeading: "Wpis z kosmicznego dziennika",
      modalCloseBtn: "Zamknij podgląd",
      modalScanOwnBtn: "🚀 Skanuj własny przedmiot",
    },
  },
  en: {
    lang: "en" as Language,
    stageMessages: enStageMessages,
    stageCopy: enStageCopy,
    stageSubtitle: enStageSubtitle,
    ttsLines: enTtsLines,
    missionSteps: enMissionSteps,
    stageTransitions: enStageTransitions,
    scienceFacts: enScienceFacts,
    modelNames: {
      yolov8: "Lunar Space Scout",
      yolo11: "Starlight Explorer",
      yolox_tiny: "☄️ Cosmic Hunter",
    } as Record<string, string>,
    ui: {
      headerLogoAlt: "University of Silesia Logo",
      headerBrand: "UNIVERSITY OF SILESIA 2026 - AI SCANNER LAB",
      headerRanking: "🏆 Explorer Ranking",
      headerBackToScanner: "🚀 Back to Scanner",
      langGroupLabel: "Interface language selector",
      startKicker: "AI Scanner · Science Fest",
      startTitle: "Cosmic Mission of Young Explorers",
      missionPlanAria: "Mission plan",
      missionPlan1: "01 · Make Observation",
      missionPlan2: "02 · Explore AI",
      missionPlan3: "03 · Unlock Artifact",
      startMissionBtn: "Start Mission",
      viewRankingBtn: "🏆 View Ranking",
      serverConnecting: "Linking…",
      serverConnected: "Connected to server",
      serverDisconnected: "No connection to server",
      highFiveBtn: "👋 Give a High-Five!",
      highFiveLines: [
        "High-five! 👋 Great to see you, explorer!",
        "Woohoo! Ready for a cosmic mission? 🚀",
        "Awesome power! Placing an item to scan? 🛰️",
        "One more time! I love giving high-fives. ✨",
      ],
      tipAria: "Tip from the robot",
      didYouKnow: "DID YOU KNOW?",
      autoCaptureSoon:
        "The scanner will automatically snap a photo and start analyzing.",
      featureHandoffTts: "Features travel further through the network. Awesome!",
      deepNeuralNet: "Deep Neural Network",
      deepNeuralSub: "Simple clues → hidden layers → recognition",
      nnLine1:
        "Dots represent artificial neurons, and lines show synaptic connection weights.",
      nnLine2:
        "Convolutional and dense layers pass signals until the classifier decision is ready.",
      creatingCard: "Creating Explorer Card...",
      missionRailAria: "Mission stages",
      missionDoneTitle: "Mission complete!",
      missionDoneSub: "Awesome work, explorer.",
      stagePrefix: "Step",
      stageZeroWaiting: "Step 0 · 👁️ Waiting for an object",
      featureMapLabel: "Feature Map",
      seeFullFeatureMap: "Next — view full feature map",
      backToScanDesc: "Back to scan overview",
      nextQuestionBtn: "Next — question",
      scannerModelLabel: "Scanner Model",
      manualActionLabel: "Manual Mode",
      takePhotoBtn: "Take a Photo",
      runScannerBtn: "Run AI Scanner",
      predictionLabel: "What do you think artificial intelligence sees?",
      predictionQuickHint:
        "Pick one of the popular objects below or type your own:",
      predictionQuickAria: "Quick object selection",
      predictionPlaceholder: "or type manually e.g. mouse, phone, remote...",
      predictionSubmitBtn: "Let's check! 🚀",
      detectedArtifactsKicker: "🎯 Detected Artifacts",
      yourGuessPrefix: "Your guess:",
      heatmapQuizAria: "AI heatmap quiz question",
      cardMissionDoneKicker: "Mission complete 🏆",
      cardClassPrefix: "Class:",
      cardMagicPowerLabel: "Magic Power",
      cardDescLabel: "Story",
      nextSaveDiscoveryBtn: "Next — save discovery",
      backToCardBtn: "Back to Explorer Card",
      explorerRewardKicker: "🏆 Explorer Reward!",
      savePromptLabel:
        "Save your discovery in the ship's logbook and join the ranking!",
      xpSummaryAria: "XP points summary",
      xpCardPrefix: "Card:",
      xpBonusPrefix: "Bonus:",
      xpTotalPrefix: "Total:",
      randomNicknameBtn: "🎲 Roll explorer nickname",
      nicknamePlaceholder: "or type your own nickname...",
      confirmLeaderboardBtn:
        "🚀 Confirm Logbook Entry & Join the Ranking",
      skipAndScanBtn: "Skip & scan another",
      cosmicPromotionKicker: "🌟 Cosmic Rank-Up!",
      rankJumpPrefix: "You jump to",
      rankJumpSuffix: "place in the cosmic ranking!",
      rankingNextPrompt:
        "🧭 Your photo and card are now on the leaderboard! What would you like to do next?",
      seeTreasureInRankingBtn: "🏆 See Your Treasure in Ranking!",
      scanNextTreasureBtn: "🚀 Scan Another Treasure!",
      nextScanCountdownPrefix: "⏱️ Next scan in",
      emptyScanKicker: "Scan Finished 🕵️",
      emptyAreaTitle: "Empty Area",
      emptyAreaClass: "Class: Common",
      emptyAreaStoryLabel: "Story",
      emptyAreaDesc:
        "The machine brain didn't spot anything here. Place the item clearly in the center or improve the lighting to help AI see shapes!",
      tryAgainBtn: "Try Again",
      viewExplorerRankingBtn: "🏆 View Explorer Ranking",
      missionAbortedTitle: "Mission Aborted",
      capturedImgAlt: "Captured treasure in scanner",
      gradcamOverlayCaption: "🔥 Grad-CAM Heatmap — where AI looked!",
      gradcamImgAlt: "Grad-CAM Heatmap",
    },
    scanner: {
      defaultAuthor: "Explorer",
      heatmapQuizOptions: [
        {
          id: "important-areas",
          label: "🔥 Image areas that influenced the AI decision the most",
        },
        {
          id: "cold-object",
          label: "❄️ Physical surface temperature of the scanned object",
        },
        { id: "object-weight", label: "⚖️ Mass and weight of the scanned item" },
        { id: "xp-points", label: "⭐ Bonus points awarded to the player" },
      ],
      predictionSuggestions: [
        { id: "phone", label: "📱 Phone" },
        { id: "bottle", label: "🍾 Bottle" },
        { id: "cup", label: "☕ Cup" },
        { id: "mouse", label: "🖱️ Mouse" },
        { id: "remote", label: "🎮 Remote" },
        { id: "book", label: "📚 Book" },
        { id: "keyboard", label: "⌨️ Keyboard" },
        { id: "clock", label: "⌚ Watch" },
      ],
      scientificNicknames: [
        "SFN Explorer",
        "Professor Pixel",
        "Neuron Researcher",
        "Digital Master",
        "Algorithm Wizard",
        "Young Scientist",
        "Cosmic Engineer",
        "AI Explorer",
      ],
      nicknamePresets: [
        "🚀 SFN Explorer",
        "🧠 AI Researcher",
        "🔬 Young Scientist",
      ],
      waitPredictionDetail:
        "Enter your cosmic guess. AI analyzes the photo independently!",
      predFeedbackCorrect: "🎉 Awesome! AI saw the same thing! +25 XP",
      predFeedbackIncorrect: "🤖 AI spotted something else!",
      predFeedbackUnknown: "✨ Let's see what AI discovered!",
      waitHeatmapDetail:
        "The color map will show what AI looked at during its decision.",
      heatmapFeedbackCorrect:
        "🎉 Yes! The map highlights key image regions. +25 XP",
      heatmapFeedbackWrong:
        "✨ Close! The map highlights regions key to AI's decision.",
      heatmapTtsCorrect: "Awesome answer.",
      heatmapTtsWrong: "Nice try.",
      fallbackArtifactName: "Mysterious Artifact",
      fallbackRarity: "Common",
      fallbackDescription: "No description",
      cameraErrorDetail:
        "Could not start the camera. Check your browser permissions.",
      yoloTtsCorrectPrefix: "Great job! Awesome guess. ",
      yoloTtsIncorrectPrefix: "Nice try. Let us check the result. ",
      yoloTtsNeutralPrefix: "Let us check the result. ",
      yoloTtsRecognized: (translated: string) =>
        `Artificial intelligence recognized: ${translated}. Do you think the scanner is always right?`,
      yoloTtsUncertain:
        "The model is not sure what is in the photo. That can happen too. Is the model always right?",
      gradcamUnavailableTts:
        "The heatmap is not available this time. Moving on in a moment.",
      transitionGradcamTts: "We have the result. Now let us check the heatmap.",
      transitionActivationWithMapTts:
        "Great! You found key image features. Now let us see how information travels further through the network.",
      transitionActivationNoMapTts:
        "Now let us see how information travels through successive network layers.",
      transitionGeminiTts:
        "Analysis almost complete. One step left. Separate fact from fantasy.",
      missionCompleteTts:
        "Awesome! Mission complete. You can check the ranking or start another mission.",
      missionStartTts:
        "Welcome, young explorer! Mission started. Prepare an object for scanning.",
      autoCaptureDetail:
        "Please wait... Artificial Intelligence is analyzing your artifact!",
      manualCaptureDetail: "Object has been scanned!",
      takePhotoFirstAlert: "Take a photo of your treasure first",
      scanningStartDetail:
        "Analysis started. Your chosen scanner model is checking the photo.",
      detectHttpError: (status: number) =>
        `Image analysis failed with HTTP error ${status}.`,
      detectMissingListError: "Scanner response is missing detections.",
      analysisWaitDetail:
        "Analysis is still running. Solve the task and wait calmly for the result.",
      analysisWaitTts:
        "Just a moment. Analyzing the photo and preparing your artifact's story.",
      noScanResultError: "Missing scan result.",
      yoloStageDetail: "How does Artificial Intelligence recognize your find?",
      gradcamStageDetailOk: "What is an AI heatmap? 🔥",
      gradcamStageDetailSkip: "The scanner could not create a heatmap..",
      activationStageDetail: "How does Artificial Intelligence think? 💡",
      geminiStageDetail: "How do language models generate text?",
      artifactErrorPrefix: "Oops!",
      scanFailedPrefix: "Could not complete analysis:",
      scanFailedGeneric: "Could not complete photo analysis.",
      dontTouchCountdown: (sec: number) =>
        `Don't touch your find — photo in ${sec}s ⏳`,
      motionWaitingDetail:
        "Artificial intelligence will automatically detect an object placed on the scanner!",
    },
    authors: {
      button: "Authors & License",
      heading: "Authors & License",
      close: "Close",
      p1: "AI Scanner project authors: Natalia Balicka, Jakub Adamczyk, Zuzanna Jasiak.",
      p2: "Copyright © 2026 the authors, for their respective contributions.",
      p3: "Project code: GNU AGPL-3.0 with additional author-attribution requirements under Section 7(b). Provided without warranty, to the extent permitted by law.",
      p4: "You may copy, modify, and redistribute the code under the license. Third-party libraries, models, logos, and assets retain their own rights and terms.",
      licenseLink: "Full AGPL-3.0 license (new tab)",
      repoLink: "Source code repository (new tab)",
      noticeSummary: "Author attribution terms — NOTICE",
    },
    challenge: {
      stages: {
        scanning: {
          title: "Find the Cosmic Edge",
          instruction: "Point out the bright vertical line in the middle:",
          explanation:
            "A filter detects simple clues like this. Many clues together help recognize full shapes.",
          hint: "A vertical line runs top to bottom — find three bright pixels stacked in the middle column.",
        },
        activation_grid: {
          title: "Signal Flow in a Neural Network",
          instruction:
            "Power the layers in order: pixels → features → decision. Touch all three stations!",
          explanation:
            "Network layers pass signals forward: artificial neurons add their votes and decide together!",
          hint: "Start at the input layer (pixels), pass through the hidden layer (features), to the decision.",
        },
        gemini_result: {
          title: "Fact or Hallucination?",
          instruction:
            "Which part of the story is made-up fantasy (AI hallucination) rather than a real camera observation?",
          explanation:
            "When AI invents things that aren't in the photo, we call it a hallucination! Always verify AI answers.",
          hint: "Separate what the camera and detector actually measured from invented sci-fi superpowers.",
        },
        yolo_result: {
          title: "Checking Model Confidence",
          instruction:
            "Check the detection score. Does high confidence (e.g. 90%) guarantee a mistake-free recognition?",
          explanation:
            "Even when AI reports a high confidence percentage, it can still be wrong! Humans always verify it.",
          hint: "Think about tricky lighting or look-alike items — can a model feel certain about a wrong answer?",
        },
        gradcam_result: {
          title: "Explore the AI Heatmap",
          instruction: "What do the warmer colors mean?",
          explanation:
            "Warm colors (reds and yellows) highlight the most important spots in the photo that guided AI's decision.",
          hint: "The map doesn't measure physical heat — colors show the mathematical weight of AI's focus.",
        },
      },
      buildInstruction:
        "Light up pixels to build a vertical line in the center, then check your pattern — that's how we spot features!",
      ttsCorrectActivation:
        "Great job! You passed information through every stage of the network.",
      ttsCorrectDefault: "Great job! Awesome answer.",
      ttsRetry: "Nice try. Check the hint and try once more.",
      taskCounter: (cur: number, total: number) => `Task ${cur} of ${total}`,
      replayInstructionAria: "Listen to the instruction again",
      replayInstructionTitle: "Listen to instruction",
      showHintAria: "Show and read hint",
      showHintTitle: "Hint",
      missionBonusLabel: "Quest bonus:",
      progressAria: "Science tasks progress",
      taskIndexAria: (idx: number) => `Task ${idx}`,
      yourTurnKicker: "Your turn, explorer",
      pixelModeGroupAria: "How to solve the task",
      findPatternBtn: "🔎 Find pattern",
      buildPatternBtn: "✦ Build your pattern",
      choosePatternGroupAria: "Choose a pixel pattern",
      patternLabel: (idx: number) => `Pattern ${idx}`,
      patternSrLabels: ["Horizontal line", "Vertical line", "Diagonal line"],
      drawGridAria: "Draw a line: three by three grid",
      pixelCellAria: (row: number, col: number) =>
        `Pixel: row ${row}, column ${col}`,
      litPixelsLabel: (count: number) => `Lit pixels: ${count} / 9`,
      checkPatternBtn: "Check my pattern",
      clearPixelsBtn: "Clear pixels",
      activateLayersAria: "Power the layers in order",
      stationLabels: ["Pixels", "Features", "Decision"],
      nextStationTts: (station: string) => `Now power station: ${station}.`,
      nextStationHint: (station: string) =>
        `Signal arrived! Now power station: ${station}.`,
      wrongStationHint: (station: string) =>
        `Power station ${station} first.`,
      storyBadge: "✨ Your task: spot the AI hallucination",
      storyGroupAria: "Spot the fantasy statement",
      storyOptions: [
        "The camera took a photo of the item.",
        "The artifact opens portals to a new galaxy.",
      ],
      storyIndicators: ["📷 Fact:", "🪐 Hallucination:"],
      yoloPhotoAlt: "Your photo used for recognition",
      currentScanLabel: "Current scan result",
      noConfidentDetection: "No confident detection",
      statisticalConfidenceSub: "Statistical model confidence.",
      yoloBadge: "🎯 Your task: choose an answer",
      yoloGroupAria: "Can AI make mistakes?",
      yoloOptions: [
        "No. A high score means the model is never wrong.",
        "Yes. Even a confident AI model can make mistakes.",
      ],
      origPhotoAlt: "Original photo of your object",
      heatmapPhotoAlt: "AI heatmap for the same photo",
      captionPhoto: "Your photo",
      captionHeatmap: "AI Heatmap",
      btnPhoto: "📷 Photo",
      sliderSrLabel: "Heatmap visibility percentage",
      sliderAriaText: (val: number) => `${val}% heatmap`,
      btnMap: "🌈 Map",
      gradcamBadge: "🔥 Your task: what do colors show?",
      gradcamGroupAria: "What do the colors represent?",
      gradcamOptions: [
        "They measure the physical temperature of the scanned object.",
        "They highlight the key spots artificial intelligence looked at.",
      ],
      solvedSuccessTitle: "✦ Cosmic job! Challenge solved!",
      solvedRetryTitle: "One more try? You've got this!",
      flyOnBtn: "Fly on →",
      retryBtn: "Let me try again ↻",
      continueBtn: "Continue →",
      skipTaskBtn: "Skip task →",
    },
    corner: {
      sectionAria: "Young Explorer Corner",
      tablistAria: "Pre-mission activities",
      completedAria: "completed",
      badgesLabel: "Badges:",
      tabs: [
        { id: "lessons" as const, emoji: "🔭", label: "How AI Works" },
        { id: "facts" as const, emoji: "💡", label: "Fun AI Facts" },
        { id: "quiz" as const, emoji: "🚀", label: "Warmup Quiz" },
        { id: "secret" as const, emoji: "🔐", label: "Pixel Mystery" },
      ],
      stepDotsAria: (cur: number, total: number) => `Step ${cur} of ${total}`,
      startOverBtn: "Start Over",
      nextStepBtn: "Next AI Step",
      factCounter: (cur: number, total: number) => `Fun AI Fact ${cur}/${total}`,
      nextFactBtn: "Next Fun AI Fact",
      explorerFacts: [
        {
          emoji: "🧠",
          title: "AI learns like humans do!",
          text: "We show a computer thousands of photos so it discovers patterns on its own — just like learning new words!",
        },
        {
          emoji: "🧩",
          title: "From lines to full shapes",
          text: "An artificial brain spots simple lines and colors first, then connects them into whole objects like Lego bricks.",
        },
        {
          emoji: "📸",
          title: "Photos are numbers to AI",
          text: "A computer doesn't see colors like we do. Every tiny dot (pixel) on the screen is simply a number to it!",
        },
        {
          emoji: "🕵️",
          title: "AI can make mistakes too!",
          text: "Artificial intelligence doesn't know everything for sure — it makes smart guesses from what it learned earlier.",
        },
        {
          emoji: "🔥",
          title: "Where does the AI brain look?",
          text: "With a colorful heatmap, scientists can peek at which exact spots in a photo the computer focused on most!",
        },
        {
          emoji: "💡",
          title: "Mistakes help AI improve",
          text: "When a computer gets something wrong, engineers tune it. Every mistake helps it perform better next time!",
        },
        {
          emoji: "🚀",
          title: "AI helps real scientists",
          text: "Artificial intelligence helps explore deep space, forecast weather, and assist doctors in hospitals.",
        },
      ],
      questionCounter: (cur: number, total: number) =>
        `Question ${cur}/${total}`,
      warmupTtsCorrect: "Great job! Awesome answer.",
      warmupTtsWrong: "Nice try. Check the right answer on screen.",
      warmupScoreLabel: (score: number, total: number) =>
        `Score: ${score}/${total} ⭐`,
      playAgainBtn: "Play Quiz Again",
      nextQuestionBtn: "Next Question",
      warmupQuestions: [
        {
          question: "What does a colorful AI heatmap show on a photo?",
          options: [
            { id: "heatmap", label: "🔥 Spots where the AI looked" },
            { id: "temperature", label: "🌡️ How hot the object feels" },
          ],
          correctId: "heatmap",
          correct:
            "Bravo, young detective! Colors reveal the most important visual clues for artificial intelligence. 🎉",
          wrong:
            "Almost! The scanner isn't a thermometer — colors show where artificial intelligence focused! 🧭",
        },
        {
          question: "What is every digital photo made of to a computer?",
          options: [
            { id: "pixels", label: "🔢 Pixels, which are tiny numbers" },
            { id: "paint", label: "🎨 Real poster paint brushstrokes" },
          ],
          correctId: "pixels",
          correct:
            "Exactly right! To a computer, an image is a giant grid of numbers describing colors. 🧮",
          wrong:
            "Not quite! Computers don't use paint — they read a photo as thousands of color numbers. 🔢",
        },
        {
          question: "Is artificial intelligence always 100% right?",
          options: [
            { id: "no", label: "🕵️ No, sometimes it makes mistakes" },
            { id: "yes", label: "💯 Yes, it knows everything" },
          ],
          correctId: "no",
          correct:
            "Awesome answer! Even the smartest AI can make mistakes, so humans should always verify it. 🔎",
          wrong:
            "AI makes mistakes too! It guesses from examples, so a human explorer should keep an eye on it. 🙂",
        },
      ],
      secretHeading: "Secret AI Fun Fact",
      secretDotsAria: (cur: number, total: number) =>
        `Mystery ${cur} of ${total}`,
      secretTitle: "Uncover pixels and guess!",
      secretSolvedHint: "The robot is proud of you — here's your reward!",
      secretNoPeeksHint: "No peeks left — time to make your guess! 🎯",
      secretPeeksHint: (peeks: number) =>
        `You have ${peeks} ${peeks === 1 ? "peek" : "peeks"} left. Click tiles, then guess what's hiding underneath.`,
      pixelGridAria: "Pixel grid to uncover",
      pixelTileAria: (idx: number, isOpen: boolean) =>
        `Pixel ${idx}${isOpen ? ", uncovered" : ", hidden"}`,
      peeksLeftAria: (left: number, budget: number) =>
        `Peeks: ${left} of ${budget}`,
      wrongTryHint:
        "Not this time! You earn one extra peek — uncover a pixel and try again. 🔎",
      puzzleSolvedTts: "Awesome! You unlocked a secret fun fact.",
      puzzleRetryTts: "Nice try. Uncover more pixels and try again.",
      nextPuzzleTts: "Next puzzle. Uncover pixels and try to spot the object.",
      nextMysteryBtn: "Next Mystery",
      pixelPuzzles: [
        {
          emoji: "🐱",
          correctId: "cat",
          answers: [
            { id: "cat", label: "🐱 Cat" },
            { id: "dog", label: "🐶 Dog" },
            { id: "bear", label: "🐻 Bear" },
          ],
          praise: "You're a pixel master! Just a few tiles were enough.",
          secret: {
            emoji: "🎛️",
            title: "AI sees the world in grids",
            text: "A photo is a grid of pixels, and each pixel is a number. The model starts with numbers and pieces shapes together — just like you did!",
          },
        },
        {
          emoji: "🚀",
          correctId: "rocket",
          answers: [
            { id: "plane", label: "✈️ Plane" },
            { id: "rocket", label: "🚀 Rocket" },
            { id: "helicopter", label: "🚁 Chopper" },
          ],
          praise: "Bravo! Rocket spotted from just a handful of pixels.",
          secret: {
            emoji: "🧱",
            title: "Networks learn in layers",
            text: "Early layers spot simple lines and colors, middle layers build shapes, and final layers recognize whole objects!",
          },
        },
        {
          emoji: "🍕",
          correctId: "pizza",
          answers: [
            { id: "pizza", label: "🍕 Pizza" },
            { id: "cake", label: "🎂 Cake" },
            { id: "sandwich", label: "🥪 Sandwich" },
          ],
          praise: "Deliciously spotted! That's right how a model guesses.",
          secret: {
            emoji: "📊",
            title: "AI shares how sure it feels",
            text: "A model doesn't just say yes or no. It gives a confidence score like 92%, helping us know when to double-check.",
          },
        },
      ],
    },
    leaderboard: {
      locale: "en-GB",
      heroTitle: "🏆 Explorer Ranking",
      heroLeadBefore:
        "All scanned treasures and Explorer Cards land right here! ",
      heroLeadStrong: "Click any card below",
      heroLeadAfter:
        " to inspect its photo and story, or return to the scanner to test your own item!",
      discoveredLabel: "Discovered treasures",
      scanNewBtn: "🚀 Scan a New Object!",
      emptyTitle: "The leaderboard awaits its first explorer!",
      emptyCopy:
        "Nobody has saved a discovery yet. Return to the scanner, place an interesting object under the camera, and claim first place!",
      startFirstScanBtn: "🚀 Start the Very First Scan!",
      gridAria: "Explorer Ranking",
      podiumTitle: "👑 Top Explorers Podium",
      podiumSub:
        "Three highest-scoring discoveries. Tap any card to read its full story!",
      userHighlightBanner: "🎯 Your Scanned Treasure!",
      newBadge: "🌟 New!",
      noPhoto: "No photo",
      explorerPrefix: "Explorer:",
      anonymousExplorer: "Anonymous",
      clickCardHint: "🔍 Click to open full card",
      galleryTitle: (count: number) =>
        `🌌 Gallery of All Discoveries (${count})`,
      gallerySub: "All items examined by science festival explorers:",
      bottomCtaTitle: "Want to score more XP and reach the podium?",
      bottomCtaCopy:
        "Return to the scanner, pick a new object, and see how artificial intelligence recognizes it!",
      bottomCtaBtn: "🚀 Back to Scanner & Explore!",
      modalAria: "Cosmic discovery details",
      modalCloseAria: "Close discovery card",
      modalExplorerHeading: "Explorer",
      modalPowerHeading: "Magic Power",
      modalStoryHeading: "Cosmic Logbook Entry",
      modalCloseBtn: "Close Preview",
      modalScanOwnBtn: "🚀 Scan Your Own Object",
    },
  },
};

export type AppDictionary = (typeof translations)[Language];

declare global {
  var __i18n: AppDictionary | undefined;
}

const STORAGE_KEY = "skaner_ai_lang";

export function getInitialLanguage(): Language {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "pl") return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return "pl";
}

export function syncGlobalLanguage(lang: Language): AppDictionary {
  const dict = translations[lang];
  if (typeof globalThis !== "undefined") {
    globalThis.__i18n = dict;
  }
  try {
    if (typeof window !== "undefined") {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, lang);
      }
      if (typeof document !== "undefined") {
        document.documentElement.lang = lang;
      }
    }
  } catch {
    // Ignore storage/document errors
  }
  return dict;
}

export type LanguageContextValue = {
  lang: Language;
  setLang: (next: Language) => void;
  t: AppDictionary;
};

export const LanguageContext = createContext<LanguageContextValue>({
  lang: "pl",
  setLang: () => {},
  t: translations.pl,
});

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
