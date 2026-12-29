"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { store } from "@/lib/storage";
import type { Note } from "@/lib/types";
import { Markdown } from "./markdown";
import { NoteDialog } from "./note-dialog";
import { Button, ErrorNote } from "./ui";
import { useSection } from "./use-section";

export function NotesSection({ projectId }: { projectId: string }) {
  const { items, error, add, edit, remove } = useSection(store.notes, projectId, "Note");
  const [open, setOpen] = useState<Note | "new" | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="flex flex-col gap-5">
      <Button variant="primary" className="self-start" onClick={() => setOpen("new")}>
        <Plus size={18} /> Add note
      </Button>
      <ErrorNote>{error}</ErrorNote>
      {items?.length === 0 && <p className="text-[15px] text-soft">No notes yet.</p>}
      {!!items?.length && (
        <ul className="flex flex-col gap-3">
          {items.map((note) => (
            <NoteCard key={note.id} note={note} onOpen={() => setOpen(note)} />
          ))}
        </ul>
      )}

      {open && (
        <NoteDialog
          note={open === "new" ? undefined : open}
          onClose={close}
          onSave={async (input) => {
            const ok = await (open === "new" ? add(input) : edit(open.id, input));
            if (ok) close();
            return ok;
          }}
          onRemove={async () => {
            if (open === "new") return;
            await remove(open);
            close();
          }}
        />
      )}
    </div>
  );
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  const name = note.title || note.body.trim().split("\n")[0].slice(0, 80);
  return (
    <li className="relative rounded-box border border-line bg-sheet p-4 transition-colors hover:border-jamun/50">
      {/* This button covers the whole card, so a click anywhere opens the note. */}
      <button
        type="button"
        aria-label={`Open note: ${name}`}
        onClick={onOpen}
        className="absolute inset-0 z-10 rounded-box"
      />
      {note.title && <h3 className="mb-1 font-semibold wrap-anywhere">{note.title}</h3>}
      <div inert className="max-h-36 overflow-hidden fade-out text-[15px] leading-6">
        {note.kind === "markdown" ? (
          <Markdown>{note.body}</Markdown>
        ) : (
          <p className="whitespace-pre-wrap wrap-anywhere">{note.body}</p>
        )}
      </div>
      <p className="mt-2 text-xs text-soft">
        {note.kind === "markdown" ? "Markdown" : "Simple"} ·{" "}
        {new Date(note.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
      </p>
    </li>
  );
}
