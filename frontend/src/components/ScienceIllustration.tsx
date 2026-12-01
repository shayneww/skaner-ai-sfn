// SPDX-License-Identifier: AGPL-3.0-only
// Additional author-attribution terms: see NOTICE in the repository root.
import type { ScanStage } from "../types/scanner";

const lessonsByLang: Record<
  "pl" | "en",
  Partial<Record<ScanStage, { title: string; description: string; kind: string }>>
> = {
  pl: {
    prediction: { title: "Najpierw twoja hipoteza..", description: "", kind: "hypothesis" },
    scanning: { title: "Od pikseli do kształtów..", description: "", kind: "pixels" },
    activation_grid: { title: "Razem łączymy wskazówki..", description: "", kind: "network" },
    yolo_result: { title: "Kształt staje się wskazówką..", description: "", kind: "detect" },
    heatmap_quiz: { title: "Gdzie szukać wskazówek?..", description: "", kind: "heatmap" },
    gradcam_result: { title: "Kolory pokazują uwagę..", description: "", kind: "heatmap" },
    gemini_result: { title: "Z rozpoznania powstaje opowieść..", description: "", kind: "story" },
    card_result: { title: "Odkrycie zapisane!", description: "", kind: "story" },
  },
  en: {
    prediction: { title: "First, your hypothesis..", description: "", kind: "hypothesis" },
    scanning: { title: "From pixels to shapes..", description: "", kind: "pixels" },
    activation_grid: { title: "Connecting clues together..", description: "", kind: "network" },
    yolo_result: { title: "A shape becomes a clear clue..", description: "", kind: "detect" },
    heatmap_quiz: { title: "Where to look for clues?..", description: "", kind: "heatmap" },
    gradcam_result: { title: "Colors show AI focus..", description: "", kind: "heatmap" },
    gemini_result: { title: "Detection turns into a story..", description: "", kind: "story" },
    card_result: { title: "Discovery saved!", description: "", kind: "story" },
  },
};

export function ScienceIllustration({ stage, compact = false, onActivate, activated = false }: {
  stage: ScanStage;
  compact?: boolean;
  onActivate?: () => void;
  activated?: boolean;
}) {
  const isEn =
    (globalThis as { __i18n?: { lang?: "pl" | "en" } }).__i18n?.lang === "en";
  const lesson = lessonsByLang[isEn ? "en" : "pl"][stage];
  if (!lesson) return null;

  return (
    <figure key={stage} className={`science-illustration science-${lesson.kind} ${compact ? "is-compact" : ""}`}>
      <svg viewBox="0 0 600 250" fill="none" aria-hidden={onActivate ? undefined : true} focusable="false">
        <ellipse cx="300" cy="126" rx="270" ry="105" stroke="currentColor" strokeOpacity=".16" strokeDasharray="5 12" />
        <path d="M28 126H572" stroke="currentColor" strokeOpacity=".12" />
        <g className="science-stars" fill="var(--star)">
          <path d="m94 35 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
          <path d="m505 194 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" />
          <circle cx="530" cy="53" r="3" /><circle cx="60" cy="180" r="3" />
        </g>
        {lesson.kind === "hypothesis" && (
          <g className="science-hypothesis-art">
            <circle cx="300" cy="117" r="77" fill="var(--moon)" fillOpacity=".06" stroke="var(--moon)" strokeWidth="2" />
            <ellipse cx="300" cy="117" rx="135" ry="42" transform="rotate(-20 300 117)" stroke="var(--pink)" strokeOpacity=".6" strokeWidth="2" />
            <path d="M280 92c0-29 47-29 47 0 0 19-27 18-27 39" stroke="var(--star)" strokeWidth="9" strokeLinecap="round" />
            <circle cx="300" cy="151" r="5" fill="var(--star)" />
            <circle className="science-neuron" cx="173" cy="159" r="9" fill="var(--pink)" />
            <text x="300" y="225">{isEn ? "OBSERVE · QUESTION · VERIFY" : "OBSERWUJ · ZAPYTAJ · SPRAWDŹ"}</text>
          </g>
        )}
        {lesson.kind === "pixels" && (
          <g>
            {Array.from({ length: 36 }, (_, index) => (
              <rect className="science-pixel" style={{ animationDelay: `${index * .035}s` }} key={index} x={100 + index % 6 * 23} y={54 + Math.floor(index / 6) * 23} width="19" height="19" rx="4" fill={index % 7 < 3 ? "var(--moon)" : "var(--pink)"} opacity={.2 + index % 4 * .2} />
            ))}
            <rect className="science-scan-window" x="118" y="72" width="73" height="73" rx="8" stroke="var(--star)" strokeWidth="3" />
            <path d="M265 122h65m-12-12 12 12-12 12" stroke="var(--star)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="361" y="60" width="137" height="137" rx="18" fill="var(--moon)" fillOpacity=".08" stroke="var(--moon)" strokeOpacity=".6" />
            <path d="M385 170v-55l30-28 29 28v55m-58-42h86" stroke="var(--green)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <text x="170" y="225">{isEn ? "PIXELS" : "PIKSELE"}</text><text x="430" y="225">{isEn ? "PATTERNS & EDGES" : "WZORY I KRAWĘDZIE"}</text>
          </g>
        )}
        {lesson.kind === "network" && (
          <g role={onActivate ? "button" : undefined} tabIndex={onActivate ? 0 : undefined}
            aria-label={onActivate ? (isEn ? "Pass features to the next layer" : "Przekaż cechy do kolejnej warstwy") : undefined}
            aria-disabled={onActivate ? activated : undefined} pointerEvents={onActivate ? "all" : undefined}
            onClick={onActivate} onKeyDown={onActivate ? event => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onActivate();
              }
            } : undefined}>
            {[0, 1, 2].map(layer => Array.from({ length: 4 }, (_, row) =>
              Array.from({ length: 4 }, (_, next) => (
                <path className={row === next ? "science-signal" : undefined} style={{ animationDelay: `${layer * .3}s` }} key={`${layer}-${row}-${next}`} d={`M${120 + layer * 120} ${66 + row * 40} L${240 + layer * 120} ${66 + next * 40}`} stroke={layer === 1 ? "var(--pink)" : "var(--moon)"} strokeOpacity={row === next ? ".8" : ".14"} strokeWidth={row === next ? "2" : "1"} />
              ))
            ))}
            {[0, 1, 2, 3].map(layer => Array.from({ length: 4 }, (_, row) => (
              <circle className="science-neuron" key={`${layer}-${row}`} cx={120 + layer * 120} cy={66 + row * 40} r="12" fill={layer === 3 ? "var(--star)" : "var(--space-deep)"} stroke={layer === 1 ? "var(--pink)" : "var(--moon)"} strokeWidth="3" style={{ animationDelay: `${layer * .3 + row * .1}s` }} />
            )))}
            <text x="120" y="225">{isEn ? "CLUES" : "CECHY"}</text><text x="300" y="225">{isEn ? "HIDDEN LAYERS" : "WARSTWY SIECI"}</text><text x="480" y="225">{isEn ? "MATCH" : "WYNIK"}</text>
          </g>
        )}
        {(lesson.kind === "detect" || lesson.kind === "heatmap") && (
          <g>
            <rect x="176" y="28" width="248" height="183" rx="24" fill="var(--moon)" fillOpacity=".05" stroke="var(--moon)" strokeOpacity=".25" />
            <path d="M278 68h44v30l17 23v57h-78v-57l17-23Z" fill="var(--moon)" fillOpacity=".24" stroke="var(--moon)" strokeWidth="3" strokeLinejoin="round" />
            <path d="M278 66h44m-61 78h78" stroke="var(--moon)" strokeWidth="5" />
            {lesson.kind === "detect" ? (
              <g className="science-detection-frame" stroke="var(--green)" strokeWidth="4" strokeLinecap="round">
                <path d="M245 93V53h35m40 0h35v40m0 60v40h-35m-40 0h-35v-40" />
                <path d="m382 93 13 13 24-27" />
              </g>
            ) : (
              <g>
                <circle className="science-heat science-heat-ring" cx="301" cy="117" r="53" fill="var(--star)" opacity=".15" />
                <circle cx="301" cy="117" r="36" fill="#ff945e" opacity=".4" />
                <circle cx="301" cy="117" r="18" fill="var(--pink)" opacity=".8" />
                <path d="M449 78v80" stroke="var(--moon)" strokeWidth="8" strokeLinecap="round" />
                <path d="M449 78v40" stroke="var(--star)" strokeWidth="8" strokeLinecap="round" />
              </g>
            )}
            <text x="300" y="237">{lesson.kind === "detect" ? (isEn ? "EXAMPLE: A BOTTLE" : "PRZYKŁAD: BUTELKA") : (isEn ? "MODEL FOCUS ≠ TEMPERATURE" : "UWAGA MODELU ≠ TEMPERATURA")}</text>
          </g>
        )}
        {lesson.kind === "story" && (
          <g>
            <rect x="103" y="68" width="100" height="120" rx="14" fill="var(--moon)" fillOpacity=".1" stroke="var(--moon)" strokeWidth="2" />
            <path d="M137 97h32v23l12 20v27h-56v-27l12-20Z" stroke="var(--moon)" strokeWidth="3" />
            <path d="M224 125h64m-12-12 12 12-12 12" stroke="var(--star)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M325 62q48-18 86 6 38-24 86-6v129q-48-18-86 6-38-24-86-6Z" fill="var(--pink)" fillOpacity=".12" stroke="var(--pink)" strokeWidth="3" strokeLinejoin="round" />
            <path className="science-story-ink" pathLength="1" d="M411 69v126m-65-94h43m-43 22h43m-43 22h31m57-44h43m-43 22h43m-43 22h31" stroke="var(--pink)" strokeOpacity=".8" strokeWidth="3" strokeLinecap="round" />
            <text x="153" y="225">{isEn ? "CAMERA VIEW" : "OBSERWACJA"}</text><text x="411" y="225">{isEn ? "FANTASY SPACE STORY" : "FANTASTYCZNA OPOWIEŚĆ"}</text>
          </g>
        )}
      </svg>
      <figcaption className="science-illustration-caption">
        <strong>{lesson.title}</strong>
        {onActivate && (
          <span role="status" className="challenge-sr-only">{activated ? (isEn ? "Features passed to the next layer!" : "Cechy przekazane do kolejnej warstwy!") : ""}</span>
        )}
      </figcaption>
    </figure>
  );
}
