// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useId, useRef } from "react";
import licenseUrl from "../legal/AGPL-3.0.txt?url";
import attributionNotice from "../legal/NOTICE.txt?raw";

export default function AuthorsNotice() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        className="authors-button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        Autorzy i licencja
      </button>
      <dialog ref={dialogRef} className="authors-dialog" aria-labelledby={titleId}>
        <div className="authors-dialog-heading">
          <h2 id={titleId}>Autorzy i licencja</h2>
          <form method="dialog">
            <button type="submit" className="authors-button" autoFocus>
              Zamknij
            </button>
          </form>
        </div>
        <p>
          Autorzy projektu Skaner AI: Natalia Balicka, Jakub Adamczyk, Zuzanna Jasiak.
        </p>
        <p>Copyright © 2026 autorzy, w zakresie ich wkładu w projekt.</p>
        <p>
          Kod projektu: GNU AGPL-3.0 z dodatkowym wymogiem zachowania informacji
          o autorach na podstawie punktu 7(b). Program jest udostępniany bez
          gwarancji, w zakresie dopuszczonym przez prawo.
        </p>
        <p>
          Możesz kopiować, modyfikować i rozpowszechniać kod zgodnie z licencją.
          Biblioteki, modele, logo i pozostałe cudze zasoby zachowują własne prawa
          i warunki.
        </p>
        <ul className="authors-links">
          <li>
            <a href={licenseUrl} target="_blank" rel="noopener noreferrer">
              Pełny tekst AGPL-3.0 (nowa karta)
            </a>
          </li>
          <li>
            <a
              href="https://github.com/shayneww/skaner-ai-sfn"
              target="_blank"
              rel="noopener noreferrer"
            >
              Repozytorium kodu źródłowego (nowa karta)
            </a>
          </li>
        </ul>
        <details>
          <summary>Warunki zachowania autorstwa — NOTICE</summary>
          <pre className="authors-notice-text">{attributionNotice}</pre>
        </details>
      </dialog>
    </>
  );
}
