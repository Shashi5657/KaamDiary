"use client";

import { Check, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { store } from "@/lib/storage";
import { matches } from "@/lib/text";
import type { Todo, TodoTerm } from "@/lib/types";
import { EmptyState, Loading, TodosArt } from "./empty-state";
import { LoadError, MANY, SearchBox, useParts } from "./list-tools";
import { Button, Choice, IconButton } from "./ui";
import { useSection } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

const NAMES = { short: "Short term", long: "Long term" } as const;
const other = (term: TodoTerm): TodoTerm => (term === "short" ? "long" : "short");

export function TodosSection({ projectId }: { projectId: string }) {
  const { items, error, reload, add, edit, remove } = useSection(store.todos, projectId, "To-do");
  const [term, setTerm] = useState<TodoTerm>("short");
  const [query, setQuery] = useState("");
  // What you just ticked stays in its place, crossed out, so nothing jumps and a wrong click is easy to undo.
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(new Set());
  const box = useRef<VoiceFieldHandle>(null);
  const name = useId();

  function show(next: TodoTerm) {
    setTerm(next);
    setJustDone(new Set());
  }

  function toggle(todo: Todo) {
    if (!todo.done) setJustDone((now) => new Set(now).add(todo.id));
    void edit(todo.id, { done: !todo.done });
  }

  const search = query.trim();
  const left = (which: TodoTerm) => items?.filter((t) => t.term === which && !t.done).length ?? 0;
  const inTerm = items?.filter((t) => t.term === term) ?? [];
  const found = search ? inTerm.filter((t) => matches(search, t.text)) : inTerm;
  const open = found.filter((t) => !t.done || justDone.has(t.id));
  const done = found.filter((t) => t.done && !justDone.has(t.id)).sort((a, b) => b.updatedAt - a.updatedAt);
  const elsewhere = search ? (items?.filter((t) => t.term !== term && matches(search, t.text)).length ?? 0) : 0;
  const otherLeft = left(other(term));

  const row = (todo: Todo) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      onToggle={() => toggle(todo)}
      onEdit={(text, newTerm) => edit(todo.id, { text, term: newTerm })}
      onRemove={() => remove(todo)}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <Choice
          label="Which to-dos"
          name={name}
          value={term}
          onChange={show}
          options={[
            ["short", NAMES.short, left("short")],
            ["long", NAMES.long, left("long")],
          ]}
        />
        {((items?.length ?? 0) > MANY || query) && (
          <SearchBox label="Search to-dos" value={query} onChange={setQuery} className="min-w-44 flex-1 sm:ml-auto sm:max-w-72" />
        )}
      </div>

      <AddTodo ref={box} term={term} onSave={(text) => add({ text, term, done: false })} />

      {!items ? (
        error ? <LoadError error={error} onRetry={reload} /> : <Loading />
      ) : (
        <>
          {open.length > 0 && <Rows key={`${term} ${search}`} todos={open} row={row} />}

          {!open.length && search && (
            <EmptyState
              title={`Nothing open matches “${search}”`}
              action={
                <>
                  <Button onClick={() => setQuery("")}>Clear search</Button>
                  {elsewhere > 0 && <Button onClick={() => show(other(term))}>See {elsewhere} in {NAMES[other(term)]}</Button>}
                </>
              }
            />
          )}
          {!open.length && !search && (
            <EmptyState
              art={<TodosArt />}
              title={done.length ? `${NAMES[term]} is all done` : `No ${NAMES[term].toLowerCase()} to-dos yet`}
              action={
                <>
                  <Button onClick={() => box.current?.focus()}>Add a to-do</Button>
                  {otherLeft > 0 && (
                    <Button onClick={() => show(other(term))}>
                      See {otherLeft} in {NAMES[other(term)]}
                    </Button>
                  )}
                </>
              }
            >
              {done.length
                ? "Everything here is finished. Add the next thing when it comes up."
                : term === "short"
                  ? "Put the things to finish today or this week here, so they don't get lost among bigger plans."
                  : "Keep bigger goals here, away from today's work, so they are not forgotten."}
            </EmptyState>
          )}

          {done.length > 0 && <Completed key={term} todos={done} opened={!!search} row={row} />}
        </>
      )}
    </div>
  );
}

function Rows({ todos, row, label = "To-dos" }: { todos: Todo[]; row: (todo: Todo) => React.ReactNode; label?: string }) {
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

/** Finished work is worth keeping, but not worth looking at every day. */
function Completed({ todos, opened, row }: { todos: Todo[]; opened: boolean; row: (todo: Todo) => React.ReactNode }) {
  const [clicked, setClicked] = useState(false);
  const open = clicked || opened;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setClicked(!open)}
        className="-ml-2 mb-1.5 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-soft transition-colors hover:text-ink"
      >
        <ChevronRight size={17} className={`transition-transform ${open ? "rotate-90" : ""}`} />
        Completed <span className="font-medium tabular-nums">{todos.length}</span>
      </button>
      {open && <Rows todos={todos} row={row} label="Completed" />}
    </div>
  );
}

function TodoRow({
  todo,
  onToggle,
  onEdit,
  onRemove,
}: {
  todo: Todo;
  onToggle: () => void;
  onEdit: (text: string, term: TodoTerm) => Promise<boolean>;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) return <EditTodo todo={todo} onSave={onEdit} onClose={() => setEditing(false)} />;

  return (
    <li className="group flex items-start py-1 pr-1.5 pl-1.5 transition-colors first:rounded-t-box last:rounded-b-box hover:bg-page/70">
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
      <span
        className={`min-w-0 flex-1 py-2 text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere ${todo.done ? "text-soft line-through" : ""}`}
      >
        {todo.text}
      </span>
      <div className="row-tools">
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

function AddTodo({ ref, term, onSave }: { ref: React.RefObject<VoiceFieldHandle | null>; term: TodoTerm; onSave: (text: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const saving = useRef(false);

  async function save() {
    const final = ref.current?.finish().trim();
    if (!final) return ref.current?.focus();
    if (saving.current) return;
    saving.current = true;
    const ok = await onSave(final);
    saving.current = false;
    if (!ok) return;
    setText("");
    ref.current?.focus();
  }

  return (
    <VoiceField
      ref={ref}
      inline
      label="New to-do"
      placeholder={`Add a ${NAMES[term].toLowerCase()} to-do`}
      value={text}
      onChange={setText}
      onEnter={save}
      className="max-h-48"
      actions={
        <Button variant="primary" onClick={save}>
          Add
        </Button>
      }
    />
  );
}

function EditTodo({ todo, onSave, onClose }: { todo: Todo; onSave: (text: string, term: TodoTerm) => Promise<boolean>; onClose: () => void }) {
  const [text, setText] = useState(todo.text);
  const [term, setTerm] = useState(todo.term);
  const field = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);
  const name = useId();

  async function save() {
    const final = field.current?.finish().trim();
    if (!final || saving.current) return;
    saving.current = true;
    if (await onSave(final, term)) onClose();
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
            ["short", NAMES.short],
            ["long", NAMES.long],
          ]}
        />
      </VoiceField>
    </li>
  );
}
