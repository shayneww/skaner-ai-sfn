import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add shuffledHeatmapOptions state
state_pattern = r'(const \[selectedHeatmapAnswer, setSelectedHeatmapAnswer\] = useState<string \| null>\(null\);)'
state_repl = r'\1\n  const [shuffledHeatmapOptions, setShuffledHeatmapOptions] = useState([...heatmapQuizOptions]);'
content = re.sub(state_pattern, state_repl, content)

# 2. Shuffle inside waitForHeatmapQuizAnswer
quiz_pattern = r'(setHeatmapQuizSubmitted\(false\);)'
quiz_repl = r'\1\n    setShuffledHeatmapOptions([...heatmapQuizOptions].sort(() => Math.random() - 0.5));'
content = re.sub(quiz_pattern, quiz_repl, content)

# 3. Replace mapping in JSX
jsx_pattern = r'\{heatmapQuizOptions\.map\(\(option\) => \{'
jsx_repl = r'{shuffledHeatmapOptions.map((option) => {'
content = re.sub(jsx_pattern, jsx_repl, content)

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
