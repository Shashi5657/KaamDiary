"use client";

import { useSyncExternalStore } from "react";
import { dayOf } from "./dates";

function listen(changed: () => void) {
  const timer = setInterval(changed, 30_000);
  window.addEventListener("focus", changed);
  return () => {
    clearInterval(timer);
    window.removeEventListener("focus", changed);
  };
}

/** Today's date, which changes by itself at midnight. Empty on the server: it doesn't know the visitor's time zone. */
export const useToday = () => useSyncExternalStore(listen, () => dayOf(new Date()), () => "");
