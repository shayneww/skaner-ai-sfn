// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Scanner from './pages/Scanner';
import Leaderboard from './pages/Leaderboard';
import { initGlobalSfx } from './utils/sfx';

export default function App() {
  useEffect(() => {
    return initGlobalSfx();
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Scanner />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
      </Routes>
    </BrowserRouter>
  );
}
