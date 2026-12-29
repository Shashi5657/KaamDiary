"use client";

import { LogoMark } from "./logo";
import { useProjects } from "./projects-context";

/** Shown beside the project list on wide screens, until a project is opened. */
export function Welcome() {
  const { projects } = useProjects();
  if (!projects) return null;
  return (
    <div className="flex min-h-dvh items-center justify-center p-10">
      <div className="flex max-w-sm flex-col items-center text-center">
        <LogoMark size={72} />
        <h1 className="mt-6 text-2xl font-semibold tracking-tight">
          {projects.length ? "Open a project" : "Start with a project"}
        </h1>
        <p className="mt-2 leading-7 text-soft">
          {projects.length
            ? "Choose one from the list on the left."
            : "Add your first project on the left. Its notes, to-dos and questions will live here."}
        </p>
      </div>
    </div>
  );
}
