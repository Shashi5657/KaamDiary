"use client";

import { Plus } from "lucide-react";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { addDays, longDay, type Day } from "@/lib/dates";
import { store } from "@/lib/storage";
import type { ProjectSummary, Todo } from "@/lib/types";
import { useToday } from "@/lib/use-today";
import { DueMenu } from "./due-menu";
import { EmptyState, Loading, TodosArt } from "./empty-state";
import { LoadError } from "./list-tools";
import { useProjects } from "./projects-context";
import { useShell } from "./shell-context";
import { useToast } from "./toast";
import { Fold, TodoList, TodoRow } from "./todo-row";
import { Button } from "./ui";
import { useItems } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

/** What to do now, from all projects together. */
export function TodayPage() {
  const today = useToday();
  return (
    <div className="mx-auto max-w-4xl px-4 pt-6 pb-28 sm:px-8 lg:pt-10">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight lg:text-3xl">Today</h1>
        <p className="mt-1 min-h-6 text-soft">{today && longDay(today)}</p>
      </header>
      {today && <Agenda key={today} today={today} />}
    </div>
  );
}

function Agenda({ today }: { today: Day }) {
  const { projects, error: projectsError, reload: reloadProjects } = useProjects();
  const { newProject } = useShell();
  const toast = useToast();
  const until = addDays(today, 7);
  const { items, error, reload, add, edit, editMany, remove } = useItems(store.todos, useCallback(() => store.agenda(until), [until]), "To-do");
  // Ticked here, so it stays in its place, crossed out, until you come back.
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(new Set());

  if (!projects || !items) {
    const problem = projectsError || error;
    return problem ? <LoadError error={problem} onRetry={() => Promise.all([reloadProjects(), reload()])} /> : <Loading />;
  }

  const active = projects.filter((p) => !p.archived);
  if (!active.length) {
    return (
      <div className="card">
        <EmptyState
          art={<TodosArt />}
          title="Your day starts with a project"
          action={
            <Button variant="primary" onClick={() => newProject()}>
              <Plus size={18} /> New project
            </Button>
          }
        >
          To-dos live inside projects. Give one a due date, and it shows up here on the right day.
        </EmptyState>
      </div>
    );
  }

  const here = items.filter((t) => !t.done || justDone.has(t.id));
  const dated = (from: Day | null, to: Day) => here.filter((t) => t.due && (!from || t.due >= from) && t.due <= to).sort((a, b) => a.due!.localeCompare(b.due!));
  const late = dated(null, addDays(today, -1));
  const now = dated(today, today);
  const soon = dated(addDays(today, 1), until);
  const unplanned = here.filter((t) => !t.due && t.term === "short");
  const stillLate = late.filter((t) => !t.done);
  const finished = [...late, ...now].length > 0 && [...late, ...now].every((t) => t.done);

  function toggle(todo: Todo) {
    if (!todo.done) setJustDone((now) => new Set(now).add(todo.id));
    void edit(todo.id, { done: !todo.done });
  }

  async function moveLate() {
    const before = stillLate.map(({ id, due }) => ({ id, changes: { due } }));
    if (await editMany(before.map(({ id }) => ({ id, changes: { due: today } }))))
      toast({ text: before.length === 1 ? "1 to-do moved to today" : `${before.length} to-dos moved to today`, undo: () => void editMany(before) });
  }

  const row = (todo: Todo, { extra, plainDue }: { extra?: ReactNode; plainDue?: boolean } = {}) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      project={projects.find((p) => p.id === todo.projectId)}
      extra={extra}
      plainDue={plainDue}
      onToggle={() => toggle(todo)}
      onEdit={(changes) => edit(todo.id, changes)}
      onRemove={() => remove(todo)}
    />
  );

  return (
    <div className="flex flex-col gap-7">
      <AddForToday today={today} projects={active} onSave={(projectId, text, due) => add(projectId, { text, term: "short", due, done: false })} />

      {late.length > 0 && (
        <Group
          title="Late"
          amount={stillLate.length}
          late
          action={
            stillLate.length > 0 && (
              <Button className="h-9 px-3 text-sm" onClick={moveLate}>
                Move all to today
              </Button>
            )
          }
        >
          <TodoList label="Late" todos={late} row={(t) => row(t)} />
        </Group>
      )}

      {now.length > 0 && (
        <Group title="Today" amount={now.filter((t) => !t.done).length}>
          <TodoList label="Today" todos={now} row={(t) => row(t, { plainDue: true })} />
        </Group>
      )}
      {finished && <p className="text-center text-[15px] font-medium text-soft">That was everything for today. Well done.</p>}

      {!late.length && !now.length && (
        <div className="card">
          <EmptyState art={<TodosArt />} title="Nothing is due today">
            {unplanned.length
              ? "Open “Not planned yet” below and choose what to do today."
              : "Add something above, or give a to-do in a project a due date. It shows up here on that day."}
          </EmptyState>
        </div>
      )}

      {unplanned.length > 0 && (
        <Fold title="Not planned yet" amount={unplanned.filter((t) => !t.done).length}>
          <p className="mb-2.5 text-sm text-soft">Short term to-dos without a due date.</p>
          <TodoList
            label="Not planned yet"
            todos={unplanned}
            row={(t) =>
              row(t, {
                extra: (
                  <button
                    type="button"
                    onClick={() => edit(t.id, { due: today })}
                    className="inline-flex h-8 items-center rounded-lg bg-page px-2.5 text-sm font-medium transition-colors hover:bg-brand-tint hover:text-brand-dark"
                  >
                    Do today
                  </button>
                ),
              })
            }
          />
        </Fold>
      )}

      {soon.length > 0 && (
        <Group title="Next 7 days" amount={soon.filter((t) => !t.done).length}>
          <TodoList label="Next 7 days" todos={soon} row={(t) => row(t)} />
        </Group>
      )}
    </div>
  );
}

function Group({ title, amount, late, action, children }: { title: string; amount: number; late?: boolean; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-3">
        <h2 className={`text-base font-semibold ${late ? "text-danger" : ""}`}>
          {title}
          {amount > 0 && <span className="ml-2 text-sm font-medium text-soft tabular-nums">{amount}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function AddForToday({
  today,
  projects,
  onSave,
}: {
  today: Day;
  projects: ProjectSummary[];
  onSave: (projectId: string, text: string, due: Day | null) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [due, setDue] = useState<Day | null>(today);
  // Kept from the start, so it doesn't change by itself when another project becomes the last one used.
  const [chosen, setChosen] = useState(projects[0].id);
  const projectId = projects.some((p) => p.id === chosen) ? chosen : projects[0].id;
  const box = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);

  async function save() {
    const final = box.current?.finish().trim();
    if (!final) return box.current?.focus();
    if (saving.current) return;
    saving.current = true;
    const ok = await onSave(projectId, final, due);
    saving.current = false;
    if (!ok) return;
    setText("");
    setDue(today);
    box.current?.focus();
  }

  return (
    <VoiceField
      ref={box}
      label="New to-do"
      placeholder="What do you want to do today?"
      value={text}
      onChange={setText}
      onEnter={save}
      className="max-h-48"
      actions={
        <Button variant="primary" onClick={save}>
          Add
        </Button>
      }
    >
      <select
        aria-label="Project"
        value={projectId}
        onChange={(e) => setChosen(e.target.value)}
        className="h-9 max-w-40 min-w-0 rounded-lg bg-page px-2 text-sm font-medium sm:max-w-64"
      >
        {[...projects]
          .sort((a, b) => a.title.localeCompare(b.title))
          .map((p) => (
            <option key={p.id} value={p.id}>
              {p.title}
            </option>
          ))}
      </select>
      <DueMenu due={due} onPick={setDue} panelClass="left-0 top-full mt-1 max-sm:-left-20" />
    </VoiceField>
  );
}
