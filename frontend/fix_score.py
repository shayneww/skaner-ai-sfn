import re

with open('src/types/scanner.ts', 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('description?: string;', 'description?: string;\n  bonus_xp?: number;')

with open('src/types/scanner.ts', 'w', encoding='utf-8') as f:
    f.write(content)

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_score = '''  const scorePredictionAnswer = useCallback((answer: string, scanResult: ScanResult) => {
    if (predictionScoredRef.current) return;
    predictionScoredRef.current = true;

    const checkResult = checkPredictionAnswer(answer, scanResult);
    setPredictionResult(checkResult);

    if (checkResult === "correct") {
      addEducationBonus();
      setPredictionFeedback("🎯 Super! AI też to zobaczyło! +25 XP");
      return;
    }

    if (checkResult === "incorrect") {
      setPredictionFeedback("❌ AI zobaczyło coś innego!");
      return;
    }

    setPredictionFeedback("👀 Zobaczmy, co odkryło AI!");
  }, [addEducationBonus]);'''

new_score = '''  const scorePredictionAnswer = useCallback((answer: string, scanResult: ScanResult) => {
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

# We also need to fix unicode issues with the old_score because of different encodings (e.g. 🎯 is sometimes ). We'll use regex.
import re
pattern = re.compile(r'const scorePredictionAnswer = useCallback\(\(answer: string, scanResult: ScanResult\).*?setPredictionFeedback\("[^"]+"\);\s*\}, \[addEducationBonus\]\);', re.DOTALL)
content = pattern.sub(new_score, content)

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
