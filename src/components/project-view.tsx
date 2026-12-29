"use client";

import { ArrowLeft, Check, CircleQuestionMark, Pencil, StickyNote, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { store } from "@/lib/storage";
import type { Project } from "@/lib/types";
import { errorText } from "@/lib/use-list";
import { NotesSection } from "./notes-section";
import { ProjectDialog } from "./project-dialog";
import { useProjects } from "./projects-context";
import { QuestionsSection } from "./questions-section";
import { TodosSection } from "./todos-section";
import { useToast } from "./toast";
import { Button, Dialog, ErrorNote, IconButton } from "./ui";

const SECTIONS = [
  ["notes", "Notes", NotesSection, StickyNote, "bg-sun text-ink"],
  ["todos", "To-dos", TodosSection, Check, "bg-brand text-white"],
  ["questions", "Questions", QuestionsSection, CircleQuestionMark, "bg-coral text-ink"],
] as const;

export function ProjectView({ id }: { id: string }) {
  const { projects, error } = useProjects();
  const project = projects?.find((p) => p.id === id);
  const title = project?.title;

  useEffect(() => {
    if (title) document.title = `${title} · KaamDiary`;
  }, [title]);

  if (!projects) return error ? <div className="p-6"><ErrorNote>{error}</ErrorNote></div> : null;
  if (!project) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <h1 className="text-xl font-semibold">This project isn&apos;t here</h1>
        <p className="text-soft">It was deleted, or it belongs to another account.</p>
        <Link href="/" className="font-semibold text-brand underline underline-offset-2">
          See all projects
        </Link>
      </div>
    );
  }
  return <OpenProject project={project} />;
}

function OpenProject({ project }: { project: Project }) {
  const [tab, setTab] = useState<string>("notes");
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);

  return (
    <div className="mx-auto max-w-[1500px] px-4 pt-4 pb-24 sm:px-6 lg:px-8 lg:pt-8">
      <Link href="/" className="-ml-1 mb-2 inline-flex h-9 items-center gap-1.5 pr-2 text-sm font-medium text-soft lg:hidden">
        <ArrowLeft size={18} /> Projects
      </Link>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere lg:text-[28px] lg:leading-9">{project.title}</h1>
          {project.description && (
            <p className="mt-1 max-w-3xl leading-6 whitespace-pre-wrap text-soft wrap-anywhere">{project.description}</p>
          )}
        </div>
        <div className="flex shrink-0">
          <IconButton label="Edit project" className="hover:bg-line" onClick={() => setOpen("edit")}>
            <Pencil size={18} />
          </IconButton>
          <IconButton label="Delete project" className="hover:bg-line" onClick={() => setOpen("delete")}>
            <Trash2 size={18} />
          </IconButton>
        </div>
      </header>

      {/* Below 1280px the sections are tabs. Above it all three sit side by side. */}
      <div className="mt-5 flex border-b border-line xl:hidden">
        {SECTIONS.map(([key, name, , Icon, color]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className={`-mb-px flex h-12 flex-1 items-center justify-center gap-2 border-b-2 text-[15px] font-semibold transition-colors sm:flex-none sm:px-5 ${
              tab === key ? "border-brand text-ink" : "border-transparent text-soft hover:text-ink"
            }`}
          >
            <span className={`flex size-5 items-center justify-center rounded-md ${color}`}>
              <Icon size={13} strokeWidth={2.5} />
            </span>
            {name}
          </button>
        ))}
      </div>

      <div className="mt-5 grid items-start gap-6 xl:mt-7 xl:grid-cols-3">
        {SECTIONS.map(([key, name, Section, Icon, color]) => (
          // Hidden, not removed, so half-typed text is still there when you switch back.
          <section key={key} aria-label={name} className={`min-w-0 ${tab === key ? "" : "max-xl:hidden"}`}>
            <h2 className="mb-3.5 flex items-center gap-2.5 text-lg font-semibold max-xl:sr-only">
              <span className={`flex size-8 items-center justify-center rounded-[9px] ${color}`}>
                <Icon size={18} strokeWidth={2.25} />
              </span>
              {name}
            </h2>
            <Section projectId={project.id} />
          </section>
        ))}
      </div>

      {open === "edit" && <ProjectDialog project={project} onClose={() => setOpen(null)} />}
      {open === "delete" && <DeleteProject project={project} onClose={() => setOpen(null)} />}
    </div>
  );
}

function DeleteProject({ project, onClose }: { project: Project; onClose: () => void }) {
  const { reload } = useProjects();
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");

  async function remove() {
    try {
      await store.projects.remove(project.id);
      router.replace("/");
      await reload();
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
