"use client";

import { Archive, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { matches, rank } from "@/lib/text";
import { ProjectTile } from "./project-tile";
import { useProjects } from "./projects-context";
import { useShell } from "./shell-context";

const MOST = 8;

/** Ctrl+K: type a few letters, press Enter, and the project is open. */
export function QuickSearch({ onClose }: { onClose: () => void }) {
  const { projects } = useProjects();
  const shell = useShell();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useId();

  useEffect(() => {
    const box = dialog.current;
    if (box && !box.open) box.showModal();
    return () => box?.close();
  }, []);

  const words = query.trim();
  const found = (projects ?? [])
    .filter((p) => (words ? matches(words, p.title, p.description) : !p.archived))
    // Active projects first, then titles with a word that starts like the search. Equal ones stay in "last used" order.
    .sort((a, b) => Number(a.archived) - Number(b.archived) || rank(words, b.title) - rank(words, a.title))
    .slice(0, MOST);
  const options = [
    ...found.map((project) => ({ id: project.id, project, run: () => router.push(`/p/${project.id}`) })),
    ...(words || !found.length ? [{ id: "new", project: null, run: () => shell.newProject(words) }] : []),
  ];
  const chosen = Math.min(at, options.length - 1);

  function run(index: number) {
    onClose();
    options[index]?.run();
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search projects"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      className="mx-auto mt-[12dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-hidden rounded-2xl bg-sheet p-0 text-ink shadow-2xl"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={19} className="shrink-0 text-soft" />
        <input
          role="combobox"
          aria-label="Search projects"
          aria-expanded="true"
          aria-controls={list}
          aria-activedescendant={`${list}-${chosen}`}
          autoComplete="off"
          placeholder="Search projects by name or description"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
            if (step) {
              e.preventDefault();
              setAt((chosen + step + options.length) % options.length);
            } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              run(chosen);
            }
          }}
          className="h-14 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-soft"
        />
      </div>
      <ul id={list} role="listbox" aria-label="Projects" className="max-h-[55dvh] overflow-y-auto p-2">
        {options.map((option, index) => (
          <li
            key={option.id}
            id={`${list}-${index}`}
            role="option"
            aria-selected={index === chosen}
            onMouseMove={() => index !== chosen && setAt(index)}
            onClick={() => run(index)}
            className={`flex h-12 cursor-pointer items-center gap-3 rounded-lg px-2.5 ${index === chosen ? "bg-page" : ""}`}
          >
            {option.project ? (
              <>
                <ProjectTile project={option.project} />
                <span className="min-w-0 flex-1 truncate font-medium">{option.project.title}</span>
                {option.project.archived ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-sm text-soft">
                    <Archive size={14} /> Archived
                  </span>
                ) : (
                  option.project.openTodos > 0 && <span className="shrink-0 text-sm text-soft">{option.project.openTodos} to do</span>
                )}
              </>
            ) : (
              <>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-brand-tint text-brand-dark">
                  <Plus size={16} />
                </span>
                <span className="min-w-0 truncate font-medium">{words ? `New project “${words}”` : "New project"}</span>
              </>
            )}
          </li>
        ))}
      </ul>
    </dialog>
  );
}
