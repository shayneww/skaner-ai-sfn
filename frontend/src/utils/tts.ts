let currentAudio: HTMLAudioElement | null = null;

export const speak = (text: string) => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  const url = `/api/tts?text=${encodeURIComponent(text)}`;
  currentAudio = new Audio(url);
  currentAudio.play().catch(e => {
    console.error("Nie udało się odtworzyć audio z Supertonic:", e);
  });
};
