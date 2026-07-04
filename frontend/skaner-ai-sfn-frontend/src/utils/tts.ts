let currentAudio: HTMLAudioElement | null = null;

export const speak = (text: string) => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  const url = `http://localhost:8000/api/tts?text=${encodeURIComponent(text)}`;
  currentAudio = new Audio(url);
  currentAudio.play().catch(e => console.error("Audio play error", e));
};