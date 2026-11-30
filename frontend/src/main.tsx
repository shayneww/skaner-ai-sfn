// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
