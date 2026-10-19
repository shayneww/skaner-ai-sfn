import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove checkPredictionAnswer
content = re.sub(r'const checkPredictionAnswer = .*?\]\);', '', content, flags=re.DOTALL)

# Fix duplicate cardCountdown
content = content.replace('  const [cardCountdown, setCardCountdown] = useState<number | null>(null);\n  const [shuffledHeatmapOptions, setShuffledHeatmapOptions] = useState([...heatmapQuizOptions]);\n  const [cardCountdown, setCardCountdown] = useState<number | null>(null);', '  const [cardCountdown, setCardCountdown] = useState<number | null>(null);\n  const [shuffledHeatmapOptions, setShuffledHeatmapOptions] = useState([...heatmapQuizOptions]);')

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
