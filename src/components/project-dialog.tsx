"use client";

import { Check } from "lucide-react";
import { useId, useRef, useState } from "react";
import { COLOR_NAMES, COLORS, colorOf, nextColor } from "@/lib/colors";
import { store } from "@/lib/storage";
import type { Project } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { Button, Dialog, ErrorNote } from "./ui";

/** Adds a project, or edits one if `project` is given. */
export function ProjectDialog({
  project,
  firstTitle = "",
  onClose,
  onSaved,
}: {
  project?: Project;
  firstTitle?: string;
  onClose: () => void;
  onSaved?: (project: Project) => void;
}) {
  const { projects, reload } = useProjects();
  const [title, setTitle] = useState(project?.title ?? firstTitle);
  const [description, setDescription] = useState(project?.description ?? "");
  const [color, setColor] = useState(() => (project ? colorOf(project) : nextColor(projects ?? [])));
  const [error, setError] = useState("");
  const colorName = useId();
  const saving = useRef(false);

  async function save() {
    if (!title.trim() || saving.current) return;
    saving.current = true;
    const input = { title: title.trim(), description: description.trim(), color };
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
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Color</legend>
          <div className="flex flex-wrap gap-1">
            {COLOR_NAMES.map((name) => (
              <label key={name} title={name} className="flex size-10 cursor-pointer items-center justify-center rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-brand">
                <input type="radio" className="sr-only" name={colorName} aria-label={name} checked={color === name} onChange={() => setColor(name)} />
                <span
                  className={`flex size-7 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-sheet ${color === name ? "ring-2 ring-ink" : ""}`}
                  style={{ backgroundColor: COLORS[name].solid }}
                >
                  {color === name && <Check size={15} strokeWidth={3} />}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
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
