"use client";

import { Archive, ArchiveRestore, Ellipsis, Pencil, Pin, PinOff, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ProjectSummary } from "@/lib/types";
import { DeleteProject } from "./delete-project";
import { Menu, MenuItem } from "./menu";
import { ProjectDialog } from "./project-dialog";
import { useProjectActions } from "./use-project-actions";

/** Everything that can be done to a project as a whole. */
export function ProjectMenu({ project, onDeleted }: { project: ProjectSummary; onDeleted?: () => void }) {
  const { pin, archive } = useProjectActions();
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);

  return (
    <>
      <Menu
        label={`Options for ${project.title}`}
        button={<Ellipsis size={20} />}
        buttonClass="inline-flex size-10 items-center justify-center rounded-lg text-soft transition-colors hover:bg-ink/6 hover:text-ink"
        panelClass="right-0 top-full mt-1"
      >
        <MenuItem icon={<Pencil />} onClick={() => setOpen("edit")}>
          Edit project
        </MenuItem>
        <MenuItem icon={project.pinned ? <PinOff /> : <Pin />} onClick={() => pin(project)}>
          {project.pinned ? "Unpin from sidebar" : "Pin to sidebar"}
        </MenuItem>
        <MenuItem icon={project.archived ? <ArchiveRestore /> : <Archive />} onClick={() => archive(project)}>
          {project.archived ? "Move back to active" : "Archive project"}
        </MenuItem>
        <hr className="my-1.5 border-line" />
        <MenuItem danger icon={<Trash2 />} onClick={() => setOpen("delete")}>
          Delete project
        </MenuItem>
      </Menu>
      {open === "edit" && <ProjectDialog project={project} onClose={() => setOpen(null)} />}
      {open === "delete" && <DeleteProject project={project} onClose={() => setOpen(null)} onDeleted={onDeleted} />}
    </>
  );
}
