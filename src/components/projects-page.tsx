"use client";

import { Pin, Plus } from "lucide-react";
import Link from "next/link";
import { useId, useState } from "react";
import { COLORS, COLOR_NAMES } from "@/lib/colors";
import { ago, matches } from "@/lib/text";
import type { ProjectSummary } from "@/lib/types";
import { EmptyState, Loading } from "./empty-state";
import { LoadError, SearchBox, useParts } from "./list-tools";
import { MoveNotes } from "./move-notes";
import { ProjectMenu } from "./project-menu";
import { ProjectTile } from "./project-tile";
import { useProjects } from "./projects-context";
import { useShell } from "./shell-context";
import { Button, Choice } from "./ui";
import { useProjectActions } from "./use-project-actions";

const SORTS = {
  recent: { name: "Last used", by: (a: ProjectSummary, b: ProjectSummary) => b.activeAt - a.activeAt },
  todos: { name: "Most to do", by: (a: ProjectSummary, b: ProjectSummary) => b.openTodos - a.openTodos },
  name: { name: "Name", by: (a: ProjectSummary, b: ProjectSummary) => a.title.localeCompare(b.title) },
};

/** The home page: every project, however many there are. */
export function ProjectsPage() {
  const { projects, error, reload } = useProjects();
  const { newProject, demo } = useShell();

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-24 sm:px-8 lg:pt-10">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">Projects</h1>
        <Button variant="primary" onClick={() => newProject()}>
          <Plus size={18} /> New project
        </Button>
      </header>
      {!demo && <MoveNotes />}
      {projects ? projects.length ? <AllProjects projects={projects} /> : <FirstProject /> : error ? <LoadError error={error} onRetry={reload} /> : <Loading rows={6} />}
    </div>
  );
}

function FirstProject() {
  const { newProject } = useShell();
  return (
    <div className="card">
      <EmptyState
        art={<ProjectsArt />}
        title="Start with one project"
        action={
          <Button variant="primary" onClick={() => newProject()}>
            <Plus size={18} /> Create your first project
          </Button>
        }
      >
        A project keeps the notes, to-dos and questions for one piece of work together. It can be a client, a feature or
        something at home.
      </EmptyState>
    </div>
  );
}

const ProjectsArt = () => (
  <svg width="216" height="104" viewBox="0 0 216 104">
    {COLOR_NAMES.slice(0, 5).map((name, i) => (
      <g key={name} transform={`translate(${8 + i * 40} ${[34, 18, 8, 18, 34][i]}) rotate(${(i - 2) * 6} 20 30)`}>
        <rect width="42" height="56" rx="9" fill={COLORS[name].solid} stroke="var(--color-sheet)" strokeWidth="3" />
        <rect x="10" y="14" width="22" height="4" rx="2" fill="#fff" opacity=".9" />
        <rect x="10" y="23" width="14" height="4" rx="2" fill="#fff" opacity=".55" />
      </g>
    ))}
  </svg>
);

function AllProjects({ projects }: { projects: ProjectSummary[] }) {
  const { newProject } = useShell();
  const [view, setView] = useState<"active" | "archived">("active");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("recent");
  const name = useId();

  const search = query.trim();
  const inView = projects.filter((p) => p.archived === (view === "archived"));
  const list = inView
    .filter((p) => !search || matches(search, p.title, p.description))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || SORTS[sort].by(a, b));
  const { shown, more } = useParts(list);
  const archived = projects.filter((p) => p.archived).length;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <SearchBox label="Filter projects" value={query} onChange={setQuery} className="min-w-52 flex-1" />
        <Choice
          label="Which projects"
          name={name}
          value={view}
          onChange={setView}
          options={[
            ["active", "Active", projects.length - archived],
            ["archived", "Archived", archived],
          ]}
        />
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className="field h-10 w-auto py-0">
          {Object.entries(SORTS).map(([key, { name }]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {shown.length > 0 ? (
        <div className="flex flex-col">
          <div aria-hidden="true" className="flex pr-[111px] pb-1.5 text-xs font-medium text-soft max-sm:hidden">
            <span className="flex-1" />
            {["To do", "Questions", "Notes"].map((name) => (
              <span key={name} className="w-20 text-right">
                {name}
              </span>
            ))}
          </div>
          <ul aria-label="Projects" className="card divide-y divide-line">
            {shown.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </ul>
          {more}
        </div>
      ) : (
        <div className="card">
          {search ? (
            <EmptyState
              title={`No ${view} project matches “${search}”`}
              action={
                <>
                  <Button onClick={() => setQuery("")}>Clear search</Button>
                  <Button variant="primary" onClick={() => newProject(search)}>
                    <Plus size={18} /> Create it
                  </Button>
                </>
              }
            />
          ) : view === "archived" ? (
            <EmptyState title="Nothing archived">
              Archive a project when the work is finished. It leaves the sidebar, and everything in it stays safe here.
            </EmptyState>
          ) : (
            <EmptyState title="No active projects" action={<Button onClick={() => setView("archived")}>See archived projects</Button>}>
              All your projects are archived.
            </EmptyState>
          )}
        </div>
      )}
    </>
  );
}

function ProjectRow({ project }: { project: ProjectSummary }) {
  const { pin } = useProjectActions();
  const counts = [
    [project.openTodos, "to do"],
    [project.questions, project.questions === 1 ? "question" : "questions"],
    [project.notes, project.notes === 1 ? "note" : "notes"],
  ] as const;
  const inside = counts.filter(([amount]) => amount > 0);

  return (
    <li
      className="group relative flex items-center gap-3.5 px-3 py-3 transition-colors first:rounded-t-box last:rounded-b-box hover:bg-page sm:px-4"
    >
      <ProjectTile project={project} size="md" />
      <div className="min-w-0 flex-1">
        {/* The link covers the row, so a click anywhere opens the project. */}
        <Link href={`/p/${project.id}`} className="block truncate font-semibold after:absolute after:inset-0">
          {project.title}
        </Link>
        <p className="truncate text-sm text-soft">
          {project.description.split("\n")[0] || `Last used ${ago(project.activeAt)}`}
        </p>
        <p className="mt-0.5 text-sm text-soft sm:hidden">{inside.map(([amount, word]) => `${amount} ${word}`).join(" · ")}</p>
      </div>
      <dl className="flex shrink-0 text-sm max-sm:hidden">
        {counts.map(([amount, word], i) => (
          <div key={i} className="w-20 text-right">
            <dt className="sr-only">{word}</dt>
            <dd className={`font-medium tabular-nums ${amount ? "" : "text-soft/60"}`}>{amount}</dd>
          </div>
        ))}
      </dl>
      <div className="relative z-10 flex shrink-0 items-center has-aria-expanded:z-20">
        <button
          type="button"
          aria-label={`Pin ${project.title}`}
          aria-pressed={project.pinned}
          title={project.pinned ? "Unpin from sidebar" : "Pin to sidebar"}
          onClick={() => pin(project)}
          className={`inline-flex size-10 items-center justify-center rounded-lg transition hover:bg-ink/6 focus-visible:opacity-100 max-sm:hidden ${
            project.pinned ? "text-ink" : "text-soft opacity-0 group-hover:opacity-100"
          }`}
        >
          <Pin size={17} fill={project.pinned ? "currentColor" : "none"} />
        </button>
        <ProjectMenu project={project} />
      </div>
    </li>
  );
}
