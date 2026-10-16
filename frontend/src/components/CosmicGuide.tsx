export function CosmicGuide({ mood }: { mood: "ready" | "hint" | "success" }) {
  return (
    <svg className={`cosmic-guide is-${mood}`} viewBox="0 0 100 90" aria-hidden="true" focusable="false">
      <ellipse cx="50" cy="46" rx="43" ry="35" fill="var(--moon)" fillOpacity=".07" stroke="var(--moon)" strokeOpacity=".4" />
      <g className="guide-body">
        <path d="M50 20v-9" stroke="var(--pink)" strokeWidth="3" />
        <circle className="guide-beacon" cx="50" cy="9" r="4" fill="var(--star)" />
        <rect x="19" y="24" width="62" height="48" rx="19" fill="var(--space-deep)" stroke="var(--moon)" strokeWidth="3" />
        <rect x="25" y="30" width="50" height="35" rx="13" fill="var(--moon)" fillOpacity=".12" />
        {mood === "success" ? (
          <path d="m31 44 5-5 5 5m18 0 5-5 5 5m-30 9q11 12 22 0" stroke="var(--green)" strokeWidth="3" strokeLinecap="round" />
        ) : (
          <g className="guide-eyes" fill="var(--moon)">
            <circle cx="36" cy="44" r="5" /><circle cx="64" cy="44" r="5" />
            <path d={mood === "hint" ? "M44 57q6-7 12 0" : "M43 54q7 6 14 0"} fill="none" stroke="var(--moon)" strokeWidth="2" strokeLinecap="round" />
          </g>
        )}
        <path d="M17 40h-6v15h6m66-15h6v15h-6" stroke="var(--pink)" strokeWidth="3" strokeLinecap="round" />
      </g>
      {mood === "success" && <path className="guide-star" d="m85 10 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="var(--star)" />}
    </svg>
  );
}
