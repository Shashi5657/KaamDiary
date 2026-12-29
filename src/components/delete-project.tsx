"use client";

import { useState } from "react";
import { store } from "@/lib/storage";
import type { ProjectSummary } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";
import { Button, Dialog, ErrorNote } from "./ui";

export function DeleteProject({ project, onClose, onDeleted }: { project: ProjectSummary; onClose: () => void; onDeleted?: () => void }) {
  const { reload } = useProjects();
  const toast = useToast();
  const [error, setError] = useState("");

  async function remove() {
    try {
      await store.projects.remove(project.id);
      onDeleted?.();
      await reload();
      onClose();
      toast({ text: "Project deleted" });
    } catch (e) {
      setError(errorText(e));
    }
  }

  return (
    <Dialog title="Delete this project?" onClose={onClose}>
      <div className="flex flex-col gap-4 px-5 pb-5">
        <p className="leading-6 wrap-anywhere">
          <strong className="font-semibold">{project.title}</strong> and all its notes, to-dos and questions will be
          deleted. You can&apos;t undo this.
          {!project.archived && " If you are only finished with it, archive it instead."}
        </p>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="danger" onClick={remove}>
            Delete project
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
