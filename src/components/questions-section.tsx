"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { store } from "@/lib/storage";
import type { Question, QuestionInput } from "@/lib/types";
import { Button, ErrorNote, IconButton } from "./ui";
import { useSection } from "./use-section";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

export function QuestionsSection({ projectId }: { projectId: string }) {
  const { items, error, add, edit, remove } = useSection(store.questions, projectId, "Question");

  return (
    <div className="flex flex-col gap-5">
      <QuestionForm onSave={add} />
      <ErrorNote>{error}</ErrorNote>
      {items?.length === 0 && <p className="text-[15px] text-soft">No questions waiting.</p>}
      {!!items?.length && (
        <ul className="card divide-y divide-line">
          {items.map((question) => (
            <QuestionRow
              key={question.id}
              question={question}
              onEdit={(input) => edit(question.id, input)}
              onRemove={() => remove(question)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function QuestionRow({
  question,
  onEdit,
  onRemove,
}: {
  question: Question;
  onEdit: (input: QuestionInput) => Promise<boolean>;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-2">
        <QuestionForm
          question={question}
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
    <li className="flex items-start py-1 pr-1 pl-3.5">
      <div className="min-w-0 flex-1 py-2 text-[15px] leading-6">
        <p className="whitespace-pre-wrap wrap-anywhere">{question.text}</p>
        {question.askTo && (
          <p className="mt-1 inline-block rounded-md bg-coral-tint px-2 text-sm font-medium text-coral-ink wrap-anywhere">
            Ask {question.askTo}
          </p>
        )}
      </div>
      <IconButton label="Edit question" className="mt-0.5" onClick={() => setEditing(true)}>
        <Pencil size={16} />
      </IconButton>
      <IconButton label="Delete question" className="mt-0.5" onClick={onRemove}>
        <Trash2 size={16} />
      </IconButton>
    </li>
  );
}

function QuestionForm({
  question,
  onSave,
  onCancel,
}: {
  question?: Question;
  onSave: (input: QuestionInput) => Promise<boolean>;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(question?.text ?? "");
  const [askTo, setAskTo] = useState(question?.askTo ?? "");
  const field = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);

  async function save() {
    const final = field.current?.finish().trim();
    if (!final || saving.current) return;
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
    >
      <input
        aria-label="Who to ask (optional)"
        placeholder="Ask whom? (optional)"
        value={askTo}
        maxLength={80}
        onChange={(e) => setAskTo(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) void save();
        }}
        className="field h-10 min-w-0 flex-1 basis-40"
      />
      <div className="order-2 flex gap-2">
        {onCancel && <Button onClick={onCancel}>Cancel</Button>}
        <Button variant="primary" onClick={save}>
          {question ? "Save" : "Add"}
        </Button>
      </div>
    </VoiceField>
  );
}
