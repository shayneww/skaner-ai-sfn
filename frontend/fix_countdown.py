import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_effect = '''  // Countdown timer for card result
  useEffect(() => {
    if (processStage === "card_result") {
      const totalSeconds = Math.floor(scanStageDurationsMs.cardReveal / 1000);
      setCardCountdown(totalSeconds);
      const interval = setInterval(() => {
        setCardCountdown(prev => {
          if (prev === null || prev <= 1) {
            clearInterval(interval);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setCardCountdown(null);
    }
  }, [processStage]);'''

new_effect = '''  // Countdown timer for card result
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
  }, [processStage]);

  useEffect(() => {
    if (cardCountdown === 0) {
      resetScannerFlow();
    }
  }, [cardCountdown, resetScannerFlow]);'''

content = content.replace(old_effect, new_effect)

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
