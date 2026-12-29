"use client";

import { Check, Pencil, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { store } from "@/lib/storage";
import type { Todo, TodoTerm } from "@/lib/types";
import { Button, Choice, ErrorNote, IconButton } from "./ui";
import { useSection } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

const TERMS = [
  ["short", "Short term"],
  ["long", "Long term"],
] as const;

export function TodosSection({ projectId }: { projectId: string }) {
  const { items, error, add, edit, remove } = useSection(store.todos, projectId, "To-do");

  return (
    <div className="flex flex-col gap-5">
      <TodoForm onSave={(text, term) => add({ text, term, done: false })} />
      <ErrorNote>{error}</ErrorNote>
      {items?.length === 0 && <p className="text-[15px] text-soft">Nothing to do yet.</p>}
      {TERMS.map(([term, name]) => {
        const todos = items?.filter((t) => t.term === term) ?? [];
        if (!todos.length) return null;
        const open = todos.filter((t) => !t.done);
        return (
          <div key={term}>
            <h3 className="mb-2 flex justify-between text-sm font-semibold text-soft">
              {name}
              <span className="font-normal">{open.length ? `${open.length} left` : "All done"}</span>
            </h3>
            <ul className="divide-y divide-line rounded-box border border-line bg-sheet">
              {[...open, ...todos.filter((t) => t.done)].map((todo) => (
                <TodoRow
                  key={todo.id}
                  todo={todo}
                  onToggle={() => edit(todo.id, { done: !todo.done })}
                  onEdit={(text, newTerm) => edit(todo.id, { text, term: newTerm })}
                  onRemove={() => remove(todo)}
                />
              ))}
            </ul>
          </div>
        );
      })}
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

  if (editing) {
    return (
      <li className="p-2">
        <TodoForm
          todo={todo}
          onCancel={() => setEditing(false)}
          onSave={async (text, term) => {
            const ok = await onEdit(text, term);
            if (ok) setEditing(false);
            return ok;
          }}
        />
      </li>
    );
  }

  return (
    <li className="flex items-start py-1 pr-1 pl-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={todo.done}
        aria-label={todo.text}
        onClick={onToggle}
        className="group flex size-10 shrink-0 items-center justify-center rounded-lg"
      >
        <span
          className={`flex size-5 items-center justify-center rounded-full border-2 transition-colors ${
            todo.done ? "border-marigold bg-marigold text-cover" : "border-soft/60 group-hover:border-jamun group-hover:bg-jamun-tint"
          }`}
        >
          {todo.done && <Check size={13} strokeWidth={3.5} />}
        </span>
      </button>
      <span
        className={`min-w-0 flex-1 py-2 text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere ${
          todo.done ? "text-soft line-through" : ""
        }`}
      >
        {todo.text}
      </span>
      <IconButton label="Edit to-do" className="mt-0.5" onClick={() => setEditing(true)}>
        <Pencil size={16} />
      </IconButton>
      <IconButton label="Delete to-do" className="mt-0.5" onClick={onRemove}>
        <Trash2 size={16} />
      </IconButton>
    </li>
  );
}

function TodoForm({
  todo,
  onSave,
  onCancel,
}: {
  todo?: Todo;
  onSave: (text: string, term: TodoTerm) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(todo?.text ?? "");
  const [term, setTerm] = useState<TodoTerm>(todo?.term ?? "short");
  const field = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);
  const name = useId();

  async function save() {
    const final = field.current?.finish().trim();
    if (!final || saving.current) return;
    saving.current = true;
    const ok = await onSave(final, term);
    saving.current = false;
    if (ok && !todo) {
      setText("");
      field.current?.focus();
    }
  }

  return (
    <VoiceField
      ref={field}
      label={todo ? "Edit to-do" : "New to-do"}
      placeholder="Add a to-do"
      value={text}
      onChange={setText}
      onEnter={save}
      autoFocus={!!todo}
      className="max-h-48"
    >
      <Choice label="Kind of to-do" name={name} value={term} options={TERMS} onChange={setTerm} />
      <div className="order-2 flex gap-2">
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button variant="primary" onClick={save}>
          {todo ? "Save" : "Add"}
        </Button>
      </div>
    </VoiceField>
  );
}
