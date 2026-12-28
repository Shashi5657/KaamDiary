"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export const errorText = (error: unknown) =>
  error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.";

/**
 * Loads a list and keeps it fresh. `items` is null until the first load.
 * `fetchList` must be stable (useCallback or a module function).
 */
export function useList<Item>(fetchList: () => Promise<Item[]>) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const next = await fetchList();
      if (mine !== latest.current) return; // a newer load has started
      setItems(next);
      setError("");
    } catch (e) {
      if (mine === latest.current) setError(errorText(e));
    }
  }, [fetchList]);

  /** Changes the list on screen without asking the server for all of it again. */
  const change = useCallback((next: (items: Item[]) => Item[]) => {
    latest.current++; // a load that already started would bring back the old list
    setItems((now) => next(now ?? []));
  }, []);

  useEffect(() => {
    void reload();
    // Another tab may have changed the data while this one was in the background.
    const onFocus = () => void reload();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [reload]);

  return { items, error, reload, change };
}
