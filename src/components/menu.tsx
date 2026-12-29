"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** A button that opens a small panel. Closes on Escape, on a click outside and after choosing something. */
export function Menu({
  label,
  button,
  buttonClass,
  panelClass,
  children,
}: {
  label: string;
  button: ReactNode;
  buttonClass: string;
  /** Where the panel sits, such as "right-0 top-full". */
  panelClass: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        e.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen(!open)}
        className={buttonClass}
      >
        {button}
      </button>
      {open && (
        <div
          className={`absolute z-30 min-w-52 rounded-xl border border-line bg-sheet p-1.5 text-ink shadow-[0_12px_32px_rgb(20_16_30/0.18)] ${panelClass}`}
          onClick={(e) => (e.target as Element).closest("button, a") && setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export function MenuItem({ icon, danger, onClick, children }: { icon: ReactNode; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium transition-colors [&_svg]:size-4 [&_svg]:shrink-0 ${
        danger ? "text-danger hover:bg-danger-tint" : "hover:bg-page [&_svg]:text-soft"
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
