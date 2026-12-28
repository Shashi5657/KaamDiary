"use client";

import { useRef, useState } from "react";
import { store } from "@/lib/storage";
import type { Project } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { Button, Dialog, ErrorNote } from "./ui";

/** Adds a project, or edits one if `project` is given. */
export function ProjectDialog({
  project,
  onClose,
  onSaved,
}: {
  project?: Project;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}) {
  const { reload } = useProjects();
  const [title, setTitle] = useState(project?.title ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [error, setError] = useState("");
  const saving = useRef(false);

  async function save() {
    if (!title.trim() || saving.current) return;
    saving.current = true;
    const input = { title: title.trim(), description: description.trim() };
    try {
      const saved = project ? await store.projects.update(project.id, input) : await store.projects.create(input);
      await reload();
      onClose();
      onSaved?.(saved);
    } catch (e) {
      setError(errorText(e));
      saving.current = false;
    }
  }

  return (
    <Dialog title={project ? "Edit project" : "New project"} onClose={onClose}>
      <form
        className="flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pt-1 pb-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Title
          <input data-autofocus className="field font-normal" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          <span>
            Description <span className="font-normal text-soft">(optional)</span>
          </span>
          <textarea className="field max-h-60 min-h-24 font-normal" value={description} onChange={(e) => setDescription(e.target.value)} />
        </label>
        <ErrorNote>{error}</ErrorNote>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!title.trim()}>
            {project ? "Save" : "Add project"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
