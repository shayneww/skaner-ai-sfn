// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import { useId, useRef } from "react";
import licenseUrl from "../legal/AGPL-3.0.txt?url";
import attributionNotice from "../legal/NOTICE.txt?raw";
import { useLanguage } from "../utils/i18n";

export default function AuthorsNotice() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { t } = useLanguage();

  return (
    <>
      <button
        type="button"
        className="authors-button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
      >
        {t.authors.button}
      </button>
      <dialog ref={dialogRef} className="authors-dialog" aria-labelledby={titleId}>
        <div className="authors-dialog-heading">
          <h2 id={titleId}>{t.authors.heading}</h2>
          <form method="dialog">
            <button type="submit" className="authors-button" autoFocus>
              {t.authors.close}
            </button>
          </form>
        </div>
        <p>{t.authors.p1}</p>
        <p>{t.authors.p2}</p>
        <p>{t.authors.p3}</p>
        <p>{t.authors.p4}</p>
        <ul className="authors-links">
          <li>
            <a href={licenseUrl} target="_blank" rel="noopener noreferrer">
              {t.authors.licenseLink}
            </a>
          </li>
          <li>
            <a
              href="https://github.com/shayneww/skaner-ai-sfn"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.authors.repoLink}
            </a>
          </li>
        </ul>
        <details>
          <summary>{t.authors.noticeSummary}</summary>
          <pre className="authors-notice-text">{attributionNotice}</pre>
        </details>
      </dialog>
    </>
  );
}
