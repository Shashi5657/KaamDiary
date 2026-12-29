"use client";

import { createContext, useContext } from "react";

type Shell = {
  /** A guest is trying the app. */
  demo: boolean;
  newProject: (title?: string) => void;
  search: () => void;
  openMenu: () => void;
};

export const ShellContext = createContext<Shell | null>(null);

/** Opens the things that belong to the whole app, not to one page. */
export function useShell() {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside AppShell");
  return value;
}
