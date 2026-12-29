"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { store } from "@/lib/storage";
import { matches } from "@/lib/text";
import type { Question, QuestionInput } from "@/lib/types";
import { EmptyState, Loading, QuestionsArt } from "./empty-state";
import { LoadError, MANY, SearchBox, useParts } from "./list-tools";
import { Button, IconButton } from "./ui";
import { useSection } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

/** "Priya" and "priya " are the same person. */
const personKey = (askTo: string) => askTo.trim().toLowerCase();

export function QuestionsSection({ projectId }: { projectId: string }) {
  const { items, error, reload, add, edit, remove } = useSection(store.questions, projectId, "Question");
  const [query, setQuery] = useState("");
  const [person, setPerson] = useState<string | null>(null); // null = everyone
  const box = useRef<VoiceFieldHandle>(null);
  const people = useId();

  // Who has questions waiting, the longest list first.
  const groups = new Map<string, { name: string; amount: number }>();
  for (const { askTo } of items ?? []) {
    const key = personKey(askTo);
    const group = groups.get(key) ?? { name: askTo.trim() || "No one yet", amount: 0 };
    groups.set(key, { ...group, amount: group.amount + 1 });
  }
  const chips = [...groups].sort((a, b) => b[1].amount - a[1].amount);
  const only = person !== null && groups.has(person) ? person : null; // that person's last question may be gone

  const search = query.trim();
  const found = (items ?? []).filter(
    (q) => (only === null || personKey(q.askTo) === only) && (!search || matches(search, q.text, q.askTo)),
  );
  const names = chips.filter(([key]) => key).map(([, group]) => group.name);

  return (
    <div className="flex flex-col gap-4">
      <QuestionForm ref={box} people={people} onSave={add} />
      <datalist id={people}>
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {(chips.length > 1 || (items?.length ?? 0) > MANY || query) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {chips.length > 1 && (
            <div role="group" aria-label="Who to ask" className="flex min-w-0 flex-wrap gap-1.5">
              <Chip on={only === null} amount={items?.length ?? 0} onClick={() => setPerson(null)}>
                Everyone
              </Chip>
              {chips.map(([key, { name, amount }]) => (
                <Chip key={key} on={only === key} amount={amount} onClick={() => setPerson(key)}>
                  {name}
                </Chip>
              ))}
            </div>
          )}
          {((items?.length ?? 0) > MANY || query) && (
            <SearchBox label="Search questions" value={query} onChange={setQuery} className="min-w-44 flex-1 sm:ml-auto sm:max-w-72" />
          )}
        </div>
      )}

      {!items ? (
        error ? <LoadError error={error} onRetry={reload} /> : <Loading />
      ) : found.length ? (
        <Rows key={`${only} ${search}`} questions={found} people={people} onEdit={edit} onRemove={remove} />
      ) : search ? (
        <EmptyState title={`No question matches “${search}”`} action={<Button onClick={() => setQuery("")}>Clear search</Button>} />
      ) : (
        <EmptyState
          art={<QuestionsArt />}
          title="No questions waiting"
          action={<Button onClick={() => box.current?.focus()}>Add a question</Button>}
        >
          Write down what you need to ask, and who can answer it. When you meet them, everything is in one list.
        </EmptyState>
      )}
    </div>
  );
}

function Chip({ on, amount, onClick, children }: { on: boolean; amount: number; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`flex h-9 max-w-56 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors ${
        on ? "border-brand bg-brand text-white" : "border-line bg-sheet hover:border-soft/50"
      }`}
    >
      <span className="truncate">{children}</span>
      <span className={`tabular-nums ${on ? "" : "text-soft"}`}>{amount}</span>
    </button>
  );
}

function Rows({
  questions,
  people,
  onEdit,
  onRemove,
}: {
  questions: Question[];
  people: string;
  onEdit: (id: string, input: QuestionInput) => Promise<boolean>;
  onRemove: (question: Question) => void;
}) {
  const { shown, more } = useParts(questions);
  return (
    <div className="flex flex-col">
      <ul aria-label="Questions" className="card divide-y divide-line">
        {shown.map((question) => (
          <QuestionRow
            key={question.id}
            question={question}
            people={people}
            onEdit={(input) => onEdit(question.id, input)}
            onRemove={() => onRemove(question)}
          />
        ))}
      </ul>
      {more}
    </div>
  );
}

function QuestionRow({
  question,
  people,
  onEdit,
  onRemove,
}: {
  question: Question;
  people: string;
  onEdit: (input: QuestionInput) => Promise<boolean>;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-2">
        <QuestionForm
          question={question}
          people={people}
          onCancel={() => setEditing(false)}
          onSave={async (input) => {
            const ok = await onEdit(input);
            if (ok) setEditing(false);
            return ok;
          }}
        />
      </li>
    );
  }

  return (
    <li className="group flex items-start py-1.5 pr-1.5 pl-4 transition-colors first:rounded-t-box last:rounded-b-box hover:bg-page/70">
      <div className="flex min-w-0 flex-1 gap-x-4 gap-y-1 py-1.5 text-[15px] leading-6 max-sm:flex-col">
        <p className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">{question.text}</p>
        {question.askTo && (
          <p className="max-w-full shrink-0 self-start sm:max-w-48 rounded-md bg-brand-tint px-2 text-sm font-medium text-brand-dark wrap-anywhere">
            Ask {question.askTo}
          </p>
        )}
      </div>
      <div className="row-tools">
        <IconButton label="Edit question" onClick={() => setEditing(true)}>
          <Pencil size={16} />
        </IconButton>
        <IconButton label="Delete question" onClick={onRemove}>
          <Trash2 size={16} />
        </IconButton>
      </div>
    </li>
  );
}

function QuestionForm({
  ref,
  question,
  people,
  onSave,
  onCancel,
}: {
  ref?: React.RefObject<VoiceFieldHandle | null>;
  question?: Question;
  /** The id of the list of names used before, offered while typing. */
  people: string;
  onSave: (input: QuestionInput) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(question?.text ?? "");
  const [askTo, setAskTo] = useState(question?.askTo ?? "");
  const own = useRef<VoiceFieldHandle>(null);
  const field = ref ?? own;
  const saving = useRef(false);

  async function save() {
    const final = field.current?.finish().trim();
    if (!final) return field.current?.focus();
    if (saving.current) return;
    saving.current = true;
    const ok = await onSave({ text: final, askTo: askTo.trim() });
    saving.current = false;
    if (ok && !question) {
      setText("");
      setAskTo("");
      field.current?.focus();
    }
  }

  return (
    <VoiceField
      ref={field}
      label={question ? "Edit question" : "New question"}
      placeholder="Add a question"
      value={text}
      onChange={setText}
      onEnter={save}
      autoFocus={!!question}
      className="max-h-48"
      actions={
        <>
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          <Button variant="primary" onClick={save}>
            {question ? "Save" : "Add"}
          </Button>
        </>
      }
    >
      <input
        aria-label="Who to ask (optional)"
        placeholder="Ask whom? (optional)"
        list={people}
        value={askTo}
        maxLength={80}
        onChange={(e) => setAskTo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) void save();
        }}
        className="h-10 min-w-0 flex-1 basis-36 rounded-lg bg-page px-3 text-[15px] outline-none placeholder:text-soft focus:shadow-[0_0_0_2px_var(--color-brand)] sm:max-w-64"
      />
    </VoiceField>
  );
}
