import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove unused vars
content = re.sub(r'const acceptedPredictionAnswers: Record<string, string\[\]> = \{.*?\};\n', '', content, flags=re.DOTALL)
content = re.sub(r'const normalizeQuizText = \(value: string\) =>.*?\.replace\(/\\s\+/g, " "\);\n', '', content, flags=re.DOTALL)
content = re.sub(r'const getPrimaryDetectionLabel = \(scanResult: ScanResult\) => scanResult\.detections\?\.\[0\]\?\.label;\n', '', content)

# 2. Use shuffledHeatmapOptions
content = content.replace('heatmapQuizOptions.map((option) => {', 'shuffledHeatmapOptions.map((option) => {')

# 3. Add shuffle trigger
content = content.replace('setHeatmapQuizSubmitted(false);', 'setHeatmapQuizSubmitted(false);\n    setShuffledHeatmapOptions([...heatmapQuizOptions].sort(() => Math.random() - 0.5));')

# 4. Use submittedPrediction in apiPromise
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

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
