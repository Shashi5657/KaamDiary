"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote } from "./ui";

/** A search box is only noise for a handful of items. */
export const MANY = 6;

export function SearchBox({ label, value, onChange, className = "" }: { label: string; value: string; onChange: (value: string) => void; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <Search size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-soft" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field h-10 py-0 pl-9"
      />
    </div>
  );
}

/** Puts a long list on screen a part at a time, so a project with a thousand items still opens at once. */
export function useParts<Item>(items: Item[], size = 50) {
  const [limit, setLimit] = useState(size);
  const left = items.length - limit;
  return {
    shown: items.slice(0, limit),
    more: left > 0 && (
      <Button className="mt-3 self-center" onClick={() => setLimit(limit + size)}>
        Show {Math.min(size, left)} more ({left} left)
      </Button>
    ),
  };
}

export function LoadError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <ErrorNote>{error}</ErrorNote>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  );
}
