import type { ReactNode } from "react";

/** A picture of what will be here, what it is for, and the one thing to do next. */
export function EmptyState({ art, title, children, action }: { art?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center sm:py-14">
      {art && <div aria-hidden="true" className="mb-5">{art}</div>}
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-[15px] leading-6 text-soft">{children}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const sheet = "fill-sheet stroke-line";
const strong = "fill-brand";
const faint = "fill-line";

export const TodosArt = () => (
  <svg width="208" height="128" viewBox="0 0 208 128">
    <rect x="28" y="4" width="152" height="34" rx="9" className={sheet} strokeWidth="1.5" opacity=".6" />
    <circle cx="47" cy="21" r="6.500" className="fill-none stroke-line" strokeWidth="2" />
    <rect x="62" y="18" width="76" height="6" rx="3" className={faint} opacity=".7" />
    <rect x="28" y="90" width="152" height="34" rx="9" className={sheet} strokeWidth="1.5" opacity=".6" />
    <circle cx="47" cy="107" r="6.500" className="fill-none stroke-line" strokeWidth="2" />
    <rect x="62" y="104" width="54" height="6" rx="3" className={faint} opacity=".7" />
    <rect x="8" y="43" width="192" height="42" rx="11" className="fill-sheet stroke-brand" strokeWidth="1.5" />
    <circle cx="33" cy="64" r="9" className={strong} />
    <path d="m29 64.200 3 3 5.200-5.800" className="fill-none stroke-white" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="54" y="60.500" width="112" height="7" rx="3.500" className="fill-brand-tint" />
    <path d="M52 64h118" className="stroke-brand" strokeWidth="1.500" opacity=".5" />
  </svg>
);

export const NotesArt = () => (
  <svg width="208" height="128" viewBox="0 0 208 128">
    <g transform="rotate(-8 70 70)">
      <rect x="34" y="20" width="78" height="96" rx="10" className={sheet} strokeWidth="1.5" />
      <rect x="47" y="38" width="42" height="6" rx="3" className={faint} />
      <rect x="47" y="52" width="52" height="5" rx="2.500" className={faint} opacity=".6" />
      <rect x="47" y="64" width="34" height="5" rx="2.500" className={faint} opacity=".6" />
    </g>
    <g transform="rotate(5 134 64)">
      <path d="M103 9h50l19 19v79a9 9 0 0 1-9 9h-60a9 9 0 0 1-9-9V18a9 9 0 0 1 9-9Z" className="fill-sheet stroke-brand" strokeWidth="1.5" />
      <path d="M153 9v12a7 7 0 0 0 7 7h12Z" className={strong} />
      <rect x="107" y="38" width="44" height="7" rx="3.500" className={strong} />
      <rect x="107" y="55" width="52" height="5" rx="2.500" className={faint} />
      <rect x="107" y="67" width="52" height="5" rx="2.500" className={faint} />
      <rect x="107" y="79" width="30" height="5" rx="2.500" className={faint} />
    </g>
  </svg>
);

export const QuestionsArt = () => (
  <svg width="208" height="128" viewBox="0 0 208 128">
    <path d="M94 58h84a11 11 0 0 1 11 11v27a11 11 0 0 1-11 11h-4v14l-17-14H94a11 11 0 0 1-11-11V69a11 11 0 0 1 11-11Z" className={sheet} strokeWidth="1.5" />
    <rect x="101" y="74" width="68" height="6" rx="3" className={faint} />
    <rect x="101" y="87" width="42" height="6" rx="3" className={faint} opacity=".6" />
    <path d="M31 8h84a12 12 0 0 1 12 12v31a12 12 0 0 1-12 12H56L38 78V63h-7a12 12 0 0 1-12-12V20A12 12 0 0 1 31 8Z" className="fill-sheet stroke-brand" strokeWidth="1.5" />
    <circle cx="43" cy="35.500" r="12" className={strong} />
    <path d="M39.600 32.600a3.500 3.500 0 1 1 4.900 3.200c-1 .5-1.500 1-1.500 2.100M43 41.200v.1" className="fill-none stroke-white" strokeWidth="2.200" strokeLinecap="round" />
    <rect x="64" y="27" width="48" height="6" rx="3" className="fill-brand-tint" />
    <rect x="64" y="39" width="32" height="6" rx="3" className="fill-brand-tint" />
  </svg>
);

/** Grey shapes while the first load runs. They fade in late, so a fast load shows nothing at all. */
export function Loading({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="late flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 rounded-box bg-line/60 motion-safe:animate-pulse" />
      ))}
    </div>
  );
}
