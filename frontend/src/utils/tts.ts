let currentAudio: HTMLAudioElement | null = null;

export const speak = (text: string) => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  const url = `/api/tts?text=${encodeURIComponent(text)}`;
  const audio = new Audio(url);
  currentAudio = audio;
  audio.play().catch(error => {
    if (currentAudio === audio && error.name !== "AbortError") {
      console.error("Nie udało się odtworzyć audio z Supertonic:", error);
    }
  });
};
