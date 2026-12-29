/** The K is a diary spine, a tick turned on its side, and the dot you click when a to-do is done. */
export function Logo({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center font-bold tracking-tight ${className}`} style={{ gap: size * 0.18, fontSize: size * 0.8 }}>
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className="shrink-0">
        <g fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 8v32" />
          <path d="M37 8 21 24l6 6" />
        </g>
        <circle cx="35.8" cy="38.8" r="5.5" className="fill-marigold" />
      </svg>
      KaamDiary
    </span>
  );
}
