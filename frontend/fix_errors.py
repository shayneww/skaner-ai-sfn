import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove unused answer arg
content = content.replace('const scorePredictionAnswer = useCallback((answer: string, scanResult: ScanResult) => {', 'const scorePredictionAnswer = useCallback((scanResult: ScanResult) => {')
content = content.replace('scorePredictionAnswer(submittedPrediction, data);', 'scorePredictionAnswer(data);')

# 2. Remove checkPredictionAnswer
content = re.sub(r'const checkPredictionAnswer = .*?\]\);', '', content, flags=re.DOTALL)

# 3. Move useEffect below resetScannerFlow
effect = '''  useEffect(() => {
    if (cardCountdown === 0) {
      resetScannerFlow();
    }
  }, [cardCountdown, resetScannerFlow]);'''

content = content.replace(effect, '')

# find resetScannerFlow and put effect after it
reset_pattern = r'(const resetScannerFlow = useCallback\(\(\) => \{.*?\}, \[.*?\]\);)'
content = re.sub(reset_pattern, r'\1\n\n' + effect, content, flags=re.DOTALL)

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
