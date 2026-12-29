"use client";

import { Check, ChevronRight, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useId, useRef, useState, type ReactNode } from "react";
import { colorOf, themeOf } from "@/lib/colors";
import type { Project, Todo, TodoInput } from "@/lib/types";
import { DueMenu } from "./due-menu";
import { useParts } from "./list-tools";
import { ProjectTile } from "./project-tile";
import { Button, Choice, IconButton } from "./ui";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

export const TERM_NAMES = { short: "Short term", long: "Long term" } as const;

type RowProps = {
  todo: Todo;
  /** On a page with to-dos from many projects: which one this belongs to. */
  project?: Project;
  /** Shown where the due date would be. */
  extra?: ReactNode;
  /** The due date is clear from the heading above, so don't repeat it. */
  plainDue?: boolean;
  onToggle: () => void;
  onEdit: (changes: Partial<TodoInput>) => Promise<boolean>;
  onRemove: () => void;
};

export function TodoRow({ todo, project, extra, plainDue = false, onToggle, onEdit, onRemove }: RowProps) {
  const [editing, setEditing] = useState(false);
  if (editing) return <EditTodo todo={todo} onSave={onEdit} onClose={() => setEditing(false)} />;

  const showDue = !!todo.due && !plainDue;
  const due = <DueMenu due={todo.due} iconOnly={!showDue} onPick={(day) => void onEdit({ due: day })} />;

  return (
    <li
      className="group flex items-start py-1 pr-1.5 pl-1.5 transition-colors first:rounded-t-box last:rounded-b-box hover:bg-page/70"
      style={project && themeOf(colorOf(project))}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.done}
        aria-label={todo.text}
        onClick={onToggle}
        className="group/dot flex size-10 shrink-0 items-center justify-center rounded-lg"
      >
        <span
          className={`flex size-5 items-center justify-center rounded-full border-2 transition-colors ${
            todo.done ? "border-brand bg-brand text-white" : "border-soft/60 group-hover/dot:border-brand group-hover/dot:bg-brand-tint"
          }`}
        >
          {todo.done && <Check size={13} strokeWidth={3.5} />}
        </span>
      </button>

      <div className="flex min-w-0 flex-1 items-start gap-x-3 max-sm:flex-col">
        <div className="min-w-0 flex-1 py-2 max-sm:w-full">
          <p className={`text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere ${todo.done ? "text-soft line-through" : ""}`}>{todo.text}</p>
          {project && (
            <Link
              href={`/p/${project.id}?tab=todos`}
              className="mt-0.5 inline-flex max-w-full items-center gap-1.5 rounded-sm text-sm text-soft hover:text-ink hover:underline"
            >
              <ProjectTile project={project} size="xs" />
              <span className="truncate">{project.title}</span>
            </Link>
          )}
        </div>
        {(showDue || extra) && !todo.done && <div className="shrink-0 py-1 max-sm:-mt-1 max-sm:mb-1">{showDue ? due : extra}</div>}
      </div>

      <div className="row-tools">
        {!showDue && !todo.done && due}
        <IconButton label="Edit to-do" onClick={() => setEditing(true)}>
          <Pencil size={16} />
        </IconButton>
        <IconButton label="Delete to-do" onClick={onRemove}>
          <Trash2 size={16} />
        </IconButton>
      </div>
    </li>
  );
}

function EditTodo({ todo, onSave, onClose }: { todo: Todo; onSave: RowProps["onEdit"]; onClose: () => void }) {
  const [text, setText] = useState(todo.text);
  const [term, setTerm] = useState(todo.term);
  const [due, setDue] = useState(todo.due);
  const field = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);
  const name = useId();

  async function save() {
    const final = field.current?.finish().trim();
    if (!final || saving.current) return;
    saving.current = true;
    if (await onSave({ text: final, term, due })) onClose();
    saving.current = false;
  }

  return (
    <li className="p-2">
      <VoiceField
        ref={field}
        label="Edit to-do"
        value={text}
        onChange={setText}
        onEnter={save}
        autoFocus
        className="max-h-48"
        actions={
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" onClick={save}>
              Save
            </Button>
          </>
        }
      >
        <Choice
          label="Term"
          name={name}
          value={term}
          onChange={setTerm}
          options={[
            ["short", TERM_NAMES.short],
            ["long", TERM_NAMES.long],
          ]}
        />
        <DueMenu due={due} onPick={setDue} panelClass="left-0 top-full mt-1" />
      </VoiceField>
    </li>
  );
}

export function TodoList({ label, todos, row }: { label: string; todos: Todo[]; row: (todo: Todo) => ReactNode }) {
  const { shown, more } = useParts(todos);
  return (
    <div className="flex flex-col">
      <ul aria-label={label} className="card divide-y divide-line">
        {shown.map(row)}
      </ul>
      {more}
    </div>
  );
}

/** A group that is closed at first: worth keeping, but not worth looking at every time. */
export function Fold({ title, amount, forceOpen = false, children }: { title: string; amount: number; forceOpen?: boolean; children: ReactNode }) {
  const [clicked, setClicked] = useState(false);
  const open = clicked || forceOpen;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setClicked(!open)}
        className="-ml-2 mb-1.5 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-soft transition-colors hover:text-ink"
      >
        <ChevronRight size={17} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        {title} <span className="font-medium tabular-nums">{amount}</span>
      </button>
      {open && children}
    </div>
  );
}
