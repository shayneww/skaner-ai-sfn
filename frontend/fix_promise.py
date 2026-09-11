import re

with open('src/pages/Scanner.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

old_block = '''    try {
      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");

      const apiPromise = fetch(
        http://localhost:8000/api/detect?model_name=\,
        { method: "POST", body: formData }
      )
        .then((res) => res.json() as Promise<ScanResult>)
        .then(
          (data) => ({ data, error: null }),
          (error: unknown) => ({ data: null, error })
        );

      const submittedPrediction = await waitForPredictionAnswer();'''

new_block = '''    try {
      const submittedPrediction = await waitForPredictionAnswer();

      const blob = await fetch(targetImage).then((res) => res.blob());
      const formData = new FormData();
      formData.append("file", blob, "capture.jpg");
      if (submittedPrediction) {
        formData.append("user_guess", submittedPrediction);
      }

      const apiPromise = fetch(
        http://localhost:8000/api/detect?model_name=\,
        { method: "POST", body: formData }
      )
        .then((res) => res.json() as Promise<ScanResult>)
        .then(
          (data) => ({ data, error: null }),
          (error: unknown) => ({ data: null, error })
        );'''

content = content.replace(old_block, new_block)

with open('src/pages/Scanner.tsx', 'w', encoding='utf-8') as f:
    f.write(content)
