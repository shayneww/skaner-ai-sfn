import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add states
content = content.replace(
    'const [leaderboardPosition, setLeaderboardPosition] = useState<number | null>(null);',
    'const [leaderboardPosition, setLeaderboardPosition] = useState<number | null>(null);\n  const [cardCountdown, setCardCountdown] = useState<number | null>(null);\n  const [shuffledHeatmapOptions, setShuffledHeatmapOptions] = useState([...heatmapQuizOptions]);'
)

# 2. Add countdown effect
effect = '''  // Countdown timer for card result
  useEffect(() => {
    if (processStage === "card_result") {
      const totalSeconds = Math.floor(scanStageDurationsMs.cardReveal / 1000);
      setCardCountdown(totalSeconds);
      const interval = setInterval(() => {
        setCardCountdown(prev => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setCardCountdown(null);
    }
  }, [processStage]);'''
content = content.replace('  }, []);\n\n  useEffect(() => {\n    if (!hasStarted) return;', '  }, []);\n\n' + effect + '\n\n  useEffect(() => {\n    if (!hasStarted) return;')

# 3. Add reset trigger for countdown (bottom of the effects)
reset_trigger = '''  useEffect(() => {
    if (cardCountdown === 0) {
      resetScannerFlow();
    }
  }, [cardCountdown, resetScannerFlow]);'''
content = content.replace('  const capturePhoto = useCallback(', reset_trigger + '\n\n  const capturePhoto = useCallback(')

# 4. Countdown JSX
countdown_jsx = '''                  {cardCountdown !== null && (
                    <p className="card-countdown">
                      ⏱️ Następny skan za {Math.floor(cardCountdown / 60)}:{String(cardCountdown % 60).padStart(2, '0')}
                    </p>
                  )}
                </article>'''
content = content.replace('                </article>', countdown_jsx, 1)

# 5. Confetti JSX
old_confetti = '''        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#ffd700', '#ff8c00', '#ff0080', '#00ff00', '#00ffff']
        });'''
new_confetti = '''        const rarityLower = (data.artifact.rarity || '').toLowerCase();
        const isLegendary = rarityLower.includes('legend') || rarityLower.includes('mitycz');
        const isEpic = rarityLower.includes('epi') || rarityLower.includes('bardzo rzadk');
        const isRare = rarityLower.includes('rzadk');
        
        if (isLegendary) {
          confetti({ particleCount: 200, spread: 120, origin: { y: 0.5 }, colors: ['#ffd700', '#ff8c00', '#ffea00'] });
          setTimeout(() => confetti({ particleCount: 150, angle: 60, spread: 80, origin: { x: 0, y: 0.6 }, colors: ['#ffd700', '#ff8c00'] }), 300);
          setTimeout(() => confetti({ particleCount: 150, angle: 120, spread: 80, origin: { x: 1, y: 0.6 }, colors: ['#ffd700', '#ff8c00'] }), 600);
        } else if (isEpic) {
          confetti({ particleCount: 180, spread: 90, origin: { y: 0.6 }, colors: ['#a855f7', '#7c3aed', '#ffd700', '#ff0080'] });
          setTimeout(() => confetti({ particleCount: 100, spread: 100, origin: { y: 0.5 }, colors: ['#a855f7', '#ffd700'] }), 400);
        } else if (isRare) {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 }, colors: ['#3b82f6', '#60a5fa', '#00ffff', '#ffd700'] });
        } else {
          confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 }, colors: ['#ffd700', '#ff8c00', '#ff0080', '#00ff00', '#00ffff'] });
        }'''
content = content.replace(old_confetti, new_confetti)

# 6. Change resetScannerFlow and others to reset new states
content = content.replace('setLeaderboardPosition(null);', 'setLeaderboardPosition(null);\n    setCardCountdown(null);')
content = content.replace('setHeatmapQuizSubmitted(false);', 'setHeatmapQuizSubmitted(false);\n    setShuffledHeatmapOptions([...heatmapQuizOptions].sort(() => Math.random() - 0.5));')

# 7. Change heatmap options map
content = content.replace('heatmapQuizOptions.map((option) => {', 'shuffledHeatmapOptions.map((option) => {')

# 8. Move apiPromise after waitForPredictionAnswer
old_api = '''    try {
      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");

      const apiPromise = fetch(
        http://localhost:8000/api/detect?model_name=,
        { method: "POST", body: formData }
      )
        .then((res) => res.json() as Promise<ScanResult>)
        .then(
          (data) => ({ data, error: null }),
          (error: unknown) => ({ data: null, error })
        );

      const submittedPrediction = await waitForPredictionAnswer();'''

new_api = '''    try {
      const submittedPrediction = await waitForPredictionAnswer();

      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");
      if (submittedPrediction) {
        formData.append("user_guess", submittedPrediction);
      }

      const apiPromise = fetch(
        http://localhost:8000/api/detect?model_name=,
        { method: "POST", body: formData }
      )
        .then((res) => res.json() as Promise<ScanResult>)
        .then(
          (data) => ({ data, error: null }),
          (error: unknown) => ({ data: null, error })
        );'''
content = content.replace(old_api, new_api)

# 9. Update scorePredictionAnswer logic
old_score = '''  const scorePredictionAnswer = useCallback((answer: string, scanResult: ScanResult) => {
    if (predictionScoredRef.current) return;
    predictionScoredRef.current = true;

    const checkResult = checkPredictionAnswer(answer, scanResult);
    setPredictionResult(checkResult);

    if (checkResult === "correct") {
      addEducationBonus();
      setPredictionFeedback("🎉 Super! AI też to zobaczyło! +25 XP");
      return;
    }

    if (checkResult === "incorrect") {
      setPredictionFeedback("🤖 AI zobaczyło coś innego!");
      return;
    }

    setPredictionFeedback("✨ Zobaczmy, co odkryło AI!");
  }, [addEducationBonus]);'''

new_score = '''  const scorePredictionAnswer = useCallback((scanResult: ScanResult) => {
    if (predictionScoredRef.current) return;
    predictionScoredRef.current = true;

    const bonus = scanResult.artifact?.bonus_xp || 0;
    if (bonus > 0) {
      bonusXpRef.current += bonus;
      setBonusXp(bonusXpRef.current);
      setPredictionResult("correct");
      setPredictionFeedback(🚀 Niesamowite! AI przyznało Ci dodatkowe + XP za Twój strzał!);
    } else {
      setPredictionResult("incorrect");
      setPredictionFeedback("👀 Zobaczmy, co odkryło AI!");
    }
  }, []);'''
content = content.replace(old_score, new_score)

# 10. Update call to scorePredictionAnswer
content = content.replace('scorePredictionAnswer(submittedPrediction, data);', 'scorePredictionAnswer(data);')

# 11. Increase isPausedRef timeout (the only remaining thing I reverted)
content = content.replace('}, 120000);', '}, 180000);')

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
