// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Scanner from './pages/Scanner';
import Leaderboard from './pages/Leaderboard';
import { initGlobalSfx } from './utils/sfx';
import {
  getInitialLanguage,
  LanguageContext,
  syncGlobalLanguage,
  translations,
  type Language,
} from './utils/i18n';
import { speech } from './utils/tts';

export default function App() {
  const [lang, setLangState] = useState<Language>(() => {
    const initial = getInitialLanguage();
    syncGlobalLanguage(initial);
    return initial;
  });

  const setLang = useCallback((next: Language) => {
    syncGlobalLanguage(next);
    speech.reset();
    setLangState(next);
  }, []);

  useEffect(() => {
    syncGlobalLanguage(lang);
  }, [lang]);

  useEffect(() => {
    return initGlobalSfx();
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Scanner />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </BrowserRouter>
    </LanguageContext.Provider>
  );
}
