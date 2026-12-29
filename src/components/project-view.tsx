"use client";

import { Archive, ArrowLeft, CircleCheck, MessageCircleQuestion, Pin, StickyNote } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { colorOf, themeOf } from "@/lib/colors";
import type { ProjectSummary } from "@/lib/types";
import { Loading } from "./empty-state";
import { LoadError } from "./list-tools";
import { NotesSection } from "./notes-section";
import { ProjectMenu } from "./project-menu";
import { ProjectTile } from "./project-tile";
import { useProjects } from "./projects-context";
import { QuestionsSection } from "./questions-section";
import { TodosSection } from "./todos-section";
import { Button } from "./ui";
import { useProjectActions } from "./use-project-actions";

const TABS = [
  { key: "todos", name: "To-dos", Icon: CircleCheck, Section: TodosSection, count: (p: ProjectSummary) => p.openTodos },
  { key: "notes", name: "Notes", Icon: StickyNote, Section: NotesSection, count: (p: ProjectSummary) => p.notes },
  { key: "questions", name: "Questions", Icon: MessageCircleQuestion, Section: QuestionsSection, count: (p: ProjectSummary) => p.questions },
] as const;
const LAST_TAB = "kaamdiary.tab";

export function ProjectView({ id }: { id: string }) {
  const { projects, error, reload } = useProjects();
  const project = projects?.find((p) => p.id === id);
  const title = project?.title;

  useEffect(() => {
    if (title) document.title = `${title} · KaamDiary`;
  }, [title]);

  if (!projects)
    return <div className="mx-auto max-w-4xl px-4 py-10 sm:px-8">{error ? <LoadError error={error} onRetry={reload} /> : <Loading />}</div>;
  if (!project) {
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 p-6 text-center">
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

function OpenProject({ project }: { project: ProjectSummary }) {
  const router = useRouter();
  const { pin, archive } = useProjectActions();
  const tabs = useRef<HTMLDivElement>(null);
  const header = useRef<HTMLElement>(null);

  // The tab is in the address, so a reload or a shared link opens the same one. Without it, the last tab used.
  const asked = useSearchParams().get("tab") ?? localStorage.getItem(LAST_TAB);
  const tab = TABS.find((t) => t.key === asked)?.key ?? "todos";

  function show(key: string) {
    localStorage.setItem(LAST_TAB, key);
    window.history.replaceState(null, "", `?tab=${key}`);
    // Far down a long list? Start the next one at its top, with the tabs still in view.
    const top = (header.current?.getBoundingClientRect().bottom ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top });
  }

  function onKeys(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = (TABS.findIndex((t) => t.key === tab) + step + TABS.length) % TABS.length;
    show(TABS[next].key);
    tabs.current?.querySelectorAll<HTMLElement>("[role=tab]")[next].focus();
  }

  return (
    <div style={themeOf(colorOf(project))}>
      <header ref={header} className="bg-brand-tint">
        <div className="mx-auto max-w-4xl px-4 pt-4 sm:px-8 lg:pt-9">
          <Link href="/" className="-ml-1 mb-3 inline-flex h-8 items-center gap-1.5 rounded-md pr-2 text-sm font-medium text-ink/70 lg:hidden">
            <ArrowLeft size={17} /> All projects
          </Link>
          <div className="flex items-start gap-4">
            <span className="max-sm:hidden">
              <ProjectTile project={project} size="lg" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl leading-8 font-bold tracking-tight wrap-anywhere lg:text-[28px] lg:leading-9">{project.title}</h1>
              {project.description && (
                <p className="mt-1 max-h-24 max-w-2xl overflow-y-auto leading-6 whitespace-pre-wrap text-ink/70 wrap-anywhere">
                  {project.description}
                </p>
              )}
            </div>
            <div className="flex shrink-0">
              <button
                type="button"
                aria-label="Pin to sidebar"
                aria-pressed={project.pinned}
                title={project.pinned ? "Unpin from sidebar" : "Pin to sidebar"}
                onClick={() => pin(project)}
                className={`inline-flex size-10 items-center justify-center rounded-lg transition-colors hover:bg-ink/6 ${project.pinned ? "text-brand-dark" : "text-ink/60"}`}
              >
                <Pin size={18} fill={project.pinned ? "currentColor" : "none"} />
              </button>
              <ProjectMenu project={project} onDeleted={() => router.replace("/")} />
            </div>
          </div>
        </div>
      </header>

      {/* The tabs stay at the top while a long list scrolls. */}
      <div className="sticky top-0 z-10 bg-brand-tint">
        <div
          ref={tabs}
          role="tablist"
          aria-label="Project sections"
          onKeyDown={onKeys}
          className="mx-auto flex max-w-4xl gap-1 px-2 pt-4 sm:px-6"
        >
          {TABS.map(({ key, name, Icon, count }) => {
            const here = tab === key;
            const amount = count(project);
            return (
              <button
                key={key}
                type="button"
                role="tab"
                id={`tab-${key}`}
                aria-selected={here}
                aria-controls={`panel-${key}`}
                tabIndex={here ? 0 : -1}
                onClick={() => show(key)}
                className={`flex h-12 items-center justify-center gap-2 rounded-t-xl px-3 text-[15px] font-semibold transition-colors max-sm:flex-1 sm:px-5 ${
                  here ? "bg-page text-ink" : "text-ink/65 hover:text-ink"
                }`}
              >
                <Icon size={18} className={`max-sm:hidden ${here ? "text-brand" : ""}`} />
                {name}
                {amount > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-px text-xs font-semibold tabular-nums ${here ? "bg-brand-tint text-brand-dark" : "bg-ink/8"}`}
                  >
                    {amount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-8 sm:pt-7">
        {project.archived && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-box bg-line/60 px-4 py-2.5 text-[15px]">
            <Archive size={17} className="text-soft" />
            <span className="flex-1">This project is archived.</span>
            <Button onClick={() => archive(project)}>Move back to active</Button>
          </div>
        )}
        {TABS.map(({ key, Section }) => (
          // Hidden, not removed, so half-typed text is still there when you switch back.
          <section key={key} role="tabpanel" id={`panel-${key}`} aria-labelledby={`tab-${key}`} hidden={tab !== key}>
            <Section projectId={project.id} />
          </section>
        ))}
      </div>
    </div>
  );
}
