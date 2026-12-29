/**
 * A diary cover shaped like a D, with a K cut out of it. Its three colors are the three sections:
 * blue for to-dos, yellow for notes, coral for questions. `white` is for blue or dark backgrounds.
 */
export function LogoMark({ size, white = false }: { size: number; white?: boolean }) {
  return (
    <svg viewBox="4 4 39 40" height={size} width={(size * 39) / 40} aria-hidden="true" className="shrink-0 overflow-visible">
      <g className={white ? "fill-white" : "fill-brand"}>
        <path d="M9 4H12.5V44H9a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z" />
        <path d="M16.9 4H23A20 20 0 0 1 30.99 5.67L16.9 20.77Z" />
      </g>
      <path className="fill-coral" d="M19.91 24 34.9 7.92A20 20 0 0 1 34.9 40.08Z" />
      <path className="fill-sun" d="M16.9 44H23A20 20 0 0 0 30.99 42.33L16.9 27.23Z" />
    </svg>
  );
}

export function Logo({ size, white = false }: { size: number; white?: boolean }) {
  return (
    <span
      className={`inline-flex items-center leading-none font-bold tracking-[-0.025em] ${white ? "text-white" : "text-ink"}`}
      style={{ gap: size * 0.32, fontSize: size * 0.9 }}
    >
      <LogoMark size={size} white={white} />
      KaamDiary
    </span>
  );
}
