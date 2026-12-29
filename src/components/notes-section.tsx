"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { store } from "@/lib/storage";
import { day, matches } from "@/lib/text";
import type { Note } from "@/lib/types";
import { EmptyState, Loading, NotesArt } from "./empty-state";
import { LoadError, MANY, SearchBox, useParts } from "./list-tools";
import { Markdown } from "./markdown";
import { NoteDialog } from "./note-dialog";
import { Button } from "./ui";
import { useSection } from "./use-section";

export function NotesSection({ projectId }: { projectId: string }) {
  const { items, error, reload, add, edit, remove } = useSection(store.notes, projectId, "Note");
  const [open, setOpen] = useState<Note | "new" | null>(null);
  const [query, setQuery] = useState("");
  const close = () => setOpen(null);

  const search = query.trim();
  const found = (items ?? []).filter((note) => !search || matches(search, note.title, note.body));
  const addButton = (
    <Button variant="primary" onClick={() => setOpen("new")}>
      <Plus size={18} /> Add note
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      {!items ? (
        error ? <LoadError error={error} onRetry={reload} /> : <Loading />
      ) : !items.length ? (
        <EmptyState art={<NotesArt />} title="No notes yet" action={addButton}>
          Meeting points, decisions, links, bits of code. Write them as simple text or markdown, or just say them.
        </EmptyState>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {items.length > MANY || query ? (
              <SearchBox label="Search notes" value={query} onChange={setQuery} className="min-w-44 flex-1 sm:max-w-80" />
            ) : (
              <p className="text-sm text-soft">{items.length === 1 ? "1 note" : `${items.length} notes`}</p>
            )}
            {addButton}
          </div>
          {found.length ? (
            <Cards key={search} notes={found} onOpen={setOpen} />
          ) : (
            <EmptyState title={`No note matches “${search}”`} action={<Button onClick={() => setQuery("")}>Clear search</Button>} />
          )}
        </>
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

function Cards({ notes, onOpen }: { notes: Note[]; onOpen: (note: Note) => void }) {
  const { shown, more } = useParts(notes, 24);
  return (
    <div className="flex flex-col">
      <ul aria-label="Notes" className="grid gap-3.5 sm:grid-cols-2">
        {shown.map((note) => (
          <NoteCard key={note.id} note={note} onOpen={() => onOpen(note)} />
        ))}
      </ul>
      {more}
    </div>
  );
}

function NoteCard({ note, onOpen }: { note: Note; onOpen: () => void }) {
  const name = note.title || note.body.trim().split("\n")[0].slice(0, 80);
  return (
    <li className="card relative flex min-w-0 flex-col p-4 transition-colors hover:border-brand/60">
      {/* This button covers the whole card, so a click anywhere opens the note. */}
      <button type="button" aria-label={`Open note: ${name}`} onClick={onOpen} className="absolute inset-0 z-1 rounded-box" />
      {note.title && <h3 className="mb-1 line-clamp-2 font-semibold wrap-anywhere">{note.title}</h3>}
      <div inert className="max-h-36 flex-1 overflow-hidden fade-out text-[15px] leading-6">
        {note.kind === "markdown" ? (
          <Markdown>{note.body}</Markdown>
        ) : (
          <p className="whitespace-pre-wrap wrap-anywhere">{note.body}</p>
        )}
      </div>
      <p className="mt-3 text-xs text-soft">
        {note.kind === "markdown" && "Markdown · "}
        {day(note.createdAt)}
      </p>
    </li>
  );
}
