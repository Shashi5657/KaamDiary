"use client";

import { store } from "@/lib/storage";
import type { Project, ProjectInput } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";

/** Pin and archive, used by the projects page and by the project itself. */
export function useProjectActions() {
  const { reload } = useProjects();
  const toast = useToast();

  async function change(project: Project, changes: Partial<ProjectInput>) {
    try {
      await store.projects.update(project.id, changes);
      await reload();
      return true;
    } catch (e) {
      toast({ text: `Not saved. ${errorText(e)}` });
      return false;
    }
  }

  return {
    pin: (project: Project) => change(project, { pinned: !project.pinned }),
    async archive(project: Project) {
      const archived = !project.archived;
      if (await change(project, { archived }))
        toast({
          text: archived ? "Project archived" : "Project is active again",
          undo: () => void change(project, { archived: !archived }),
        });
    },
  };
}
