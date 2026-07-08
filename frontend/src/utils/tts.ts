let currentAudio: HTMLAudioElement | null = null;

const speakFallback = (text: string) => {
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }

  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const polishVoice = voices.find(voice => voice.lang === 'pl-PL' || voice.lang.includes('pl'));
  
  if (polishVoice) {
    utterance.voice = polishVoice;
  }

  window.speechSynthesis.speak(utterance);
};

export const speak = (text: string) => {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }
  
  const url = `http://localhost:8000/api/tts?text=${encodeURIComponent(text)}`;
  currentAudio = new Audio(url);
  currentAudio.play().catch(e => {
    console.error("Błąd API:", e);
    speakFallback(text);
  });
};