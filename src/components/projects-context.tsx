"use client";

import { createContext, useContext, type ReactNode } from "react";
import { store } from "@/lib/storage";
import type { ProjectSummary } from "@/lib/types";
import { useList } from "@/lib/use-list";

type Value = { projects: ProjectSummary[] | null; error: string; reload: () => Promise<void> };

const ProjectsContext = createContext<Value | null>(null);

export function ProjectsProvider({ children }: { children: ReactNode }) {
  const { items, error, reload } = useList(store.projects.list);
  return <ProjectsContext value={{ projects: items, error, reload }}>{children}</ProjectsContext>;
}

export function useProjects() {
  const value = useContext(ProjectsContext);
  if (!value) throw new Error("useProjects must be used inside ProjectsProvider");
  return value;
}
