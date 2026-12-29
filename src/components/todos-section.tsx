"use client";

import { useId, useRef, useState } from "react";
import { store } from "@/lib/storage";
import type { Day } from "@/lib/dates";
import { matches } from "@/lib/text";
import type { Todo, TodoTerm } from "@/lib/types";
import { DueMenu } from "./due-menu";
import { EmptyState, Loading, TodosArt } from "./empty-state";
import { LoadError, MANY, SearchBox } from "./list-tools";
import { Fold, TERM_NAMES, TodoList, TodoRow } from "./todo-row";
import { Button, Choice } from "./ui";
import { useSection } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

const other = (term: TodoTerm): TodoTerm => (term === "short" ? "long" : "short");

const ORDER = "kaamdiary.todoOrder";
/** Text order is date order. Without a date comes last. */
const byDue = (a: Todo, b: Todo) => (a.due ?? "9999").localeCompare(b.due ?? "9999");

export function TodosSection({ projectId }: { projectId: string }) {
  const { items, error, reload, add, edit, remove } = useSection(store.todos, projectId, "To-do");
  const [term, setTerm] = useState<TodoTerm>("short");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState(() => localStorage.getItem(ORDER) ?? "new");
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
  if (order === "due") open.sort(byDue); // equal ones stay newest first
  const done = found.filter((t) => t.done && !justDone.has(t.id)).sort((a, b) => b.updatedAt - a.updatedAt);
  const elsewhere = search ? (items?.filter((t) => t.term !== term && matches(search, t.text)).length ?? 0) : 0;
  const otherLeft = left(other(term));

  const row = (todo: Todo) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      onToggle={() => toggle(todo)}
      onEdit={(changes) => edit(todo.id, changes)}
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
            ["short", TERM_NAMES.short, left("short")],
            ["long", TERM_NAMES.long, left("long")],
          ]}
        />
        {inTerm.some((t) => t.due && !t.done) && (
          <select
            aria-label="Order"
            value={order}
            onChange={(e) => {
              setOrder(e.target.value);
              localStorage.setItem(ORDER, e.target.value);
            }}
            className="field h-10 w-auto py-0"
          >
            <option value="new">Newest first</option>
            <option value="due">By due date</option>
          </select>
        )}
        {((items?.length ?? 0) > MANY || query) && (
          <SearchBox label="Search to-dos" value={query} onChange={setQuery} className="min-w-44 flex-1 sm:ml-auto sm:max-w-72" />
        )}
      </div>

      <AddTodo ref={box} term={term} onSave={(text, due) => add({ text, term, due, done: false })} />

      {!items ? (
        error ? <LoadError error={error} onRetry={reload} /> : <Loading />
      ) : (
        <>
          {open.length > 0 && <TodoList key={`${term} ${search}`} label="To-dos" todos={open} row={row} />}

          {!open.length && search && (
            <EmptyState
              title={`Nothing open matches “${search}”`}
              action={
                <>
                  <Button onClick={() => setQuery("")}>Clear search</Button>
                  {elsewhere > 0 && <Button onClick={() => show(other(term))}>See {elsewhere} in {TERM_NAMES[other(term)]}</Button>}
                </>
              }
            />
          )}
          {!open.length && !search && (
            <EmptyState
              art={<TodosArt />}
              title={done.length ? `${TERM_NAMES[term]} is all done` : `No ${TERM_NAMES[term].toLowerCase()} to-dos yet`}
              action={
                <>
                  <Button onClick={() => box.current?.focus()}>Add a to-do</Button>
                  {otherLeft > 0 && (
                    <Button onClick={() => show(other(term))}>
                      See {otherLeft} in {TERM_NAMES[other(term)]}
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

          {done.length > 0 && (
            <Fold key={term} title="Completed" amount={done.length} forceOpen={!!search}>
              <TodoList label="Completed" todos={done} row={row} />
            </Fold>
          )}
        </>
      )}
    </div>
  );
}

function AddTodo({
  ref,
  term,
  onSave,
}: {
  ref: React.RefObject<VoiceFieldHandle | null>;
  term: TodoTerm;
  onSave: (text: string, due: Day | null) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [due, setDue] = useState<Day | null>(null);
  const saving = useRef(false);

  async function save() {
    const final = ref.current?.finish().trim();
    if (!final) return ref.current?.focus();
    if (saving.current) return;
    saving.current = true;
    const ok = await onSave(final, due);
    saving.current = false;
    if (!ok) return;
    setText("");
    setDue(null);
    ref.current?.focus();
  }

  return (
    <VoiceField
      ref={ref}
      inline
      label="New to-do"
      placeholder={`Add a ${TERM_NAMES[term].toLowerCase()} to-do`}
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
      <DueMenu due={due} onPick={setDue} panelClass="top-full mt-1 left-0 sm:right-0 sm:left-auto" />
    </VoiceField>
  );
}
