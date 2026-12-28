"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { Note, NoteInput, NoteKind } from "@/lib/types";
import { Markdown } from "./markdown";
import { Button, Choice, Dialog, ErrorNote } from "./ui";
import { VoiceField, type VoiceFieldHandle } from "./voice-field";

const KINDS = [
  ["simple", "Simple"],
  ["markdown", "Markdown"],
] as const;

const VIEWS = [
  ["write", "Write"],
  ["preview", "Preview"],
] as const;

type Props = {
  note?: Note;
  onClose: () => void;
  onSave: (input: NoteInput) => Promise<boolean>;
  onRemove: () => void;
};

/** Opens a saved note for reading, or goes straight to writing for a new one. */
export function NoteDialog(props: Props) {
  const [editing, setEditing] = useState(!props.note);
  const { note, onClose, onRemove } = props;

  if (editing || !note) return <NoteEditor {...props} />;

  return (
    <Dialog key="read" wide title={note.title || "Note"} onClose={onClose}>
      <div className="min-h-0 overflow-y-auto px-5 pb-5">
        {note.kind === "markdown" ? (
          <Markdown>{note.body}</Markdown>
        ) : (
          <p className="text-[15px] leading-6 whitespace-pre-wrap wrap-anywhere">{note.body}</p>
        )}
      </div>
      <footer className="flex justify-between gap-2 border-t border-line px-5 py-3">
        <Button onClick={onRemove}>
          <Trash2 size={16} /> Delete
        </Button>
        <Button variant="primary" onClick={() => setEditing(true)}>
          <Pencil size={16} /> Edit
        </Button>
      </footer>
    </Dialog>
  );
}

function NoteEditor({ note, onClose, onSave }: Props) {
  const [kind, setKind] = useState<NoteKind>(note?.kind ?? "simple");
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [view, setView] = useState<"write" | "preview">("write");
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const field = useRef<VoiceFieldHandle>(null);
  const saving = useRef(false);
  const kindName = useId();
  const viewName = useId();

  const changed = title !== (note?.title ?? "") || body !== (note?.body ?? "") || (!!note && kind !== note.kind);
  const preview = kind === "markdown" && view === "preview";

  // Closing the browser tab with unsaved text asks first.
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function save() {
    const finalBody = field.current?.finish() ?? body;
    if ((!finalBody.trim() && !title.trim()) || saving.current) return;
    saving.current = true;
    setFailed(!(await onSave({ kind, title: title.trim(), body: finalBody.trimEnd() })));
    saving.current = false;
  }

  function close() {
    if (changed) setAsking(true);
    else onClose();
  }

  return (
    <Dialog key="write" wide title={note ? "Edit note" : "New note"} onClose={close}>
      <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-5 pt-1 pb-4">
        <div className="flex flex-wrap justify-between gap-2">
          <Choice label="Kind of note" name={kindName} value={kind} options={KINDS} onChange={setKind} />
          {kind === "markdown" && (
            <Choice
              label="View"
              name={viewName}
              value={view}
              options={VIEWS}
              onChange={(next) => {
                field.current?.finish();
                setView(next);
              }}
            />
          )}
        </div>
        <input
          aria-label="Note title (optional)"
          placeholder="Title (optional)"
          value={title}
          maxLength={160}
          onChange={(e) => setTitle(e.target.value)}
          className="field font-semibold"
        />
        {preview ? (
          <div className="min-h-56 rounded-box border border-line px-3 py-2">
            {body.trim() ? <Markdown>{body}</Markdown> : <p className="text-[15px] text-soft">Nothing to preview.</p>}
          </div>
        ) : (
          <VoiceField
            ref={field}
            label="Note"
            placeholder={kind === "markdown" ? "Write markdown: # heading, - list, **bold**, `code`" : "Write your note"}
            value={body}
            onChange={setBody}
            autoFocus
            className={`max-h-[50dvh] min-h-56 ${kind === "markdown" ? "font-mono text-sm" : ""}`}
          />
        )}
        <ErrorNote>{failed && "Not saved. Your text is still here, so copy it or try again."}</ErrorNote>
      </div>
      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3">
        {asking ? (
          <>
            <p role="alert" className="mr-auto text-[15px]">
              Leave without saving?
            </p>
            <Button onClick={() => setAsking(false)}>Keep writing</Button>
            <Button variant="danger" onClick={onClose}>
              Don&apos;t save
            </Button>
          </>
        ) : (
          <>
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" onClick={save}>
              Save note
            </Button>
          </>
        )}
      </footer>
    </Dialog>
  );
}
