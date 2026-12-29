"use client";

import { useEffect, useState } from "react";
import type { Backup } from "@/lib/schemas";
import { store } from "@/lib/storage";
import { markBrowserDiaryMoved, readBrowserDiary } from "@/lib/storage/browser-diary";
import { errorText } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";

/** Offers to copy the diary from before accounts, which is still in this browser, into the account. */
export function MoveNotes() {
  const { reload } = useProjects();
  const toast = useToast();
  const [diary, setDiary] = useState<Backup | null>(null);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    readBrowserDiary().then(setDiary, () => {}); // no old diary, or storage is blocked: nothing to offer
  }, []);

  if (!diary) return null;
  const count = diary.projects.length === 1 ? "1 project" : `${diary.projects.length} projects`;

  async function move() {
    if (!diary) return;
    setMoving(true);
    try {
      await store.importAll(diary);
      markBrowserDiaryMoved();
      await reload();
      setDiary(null);
      toast({ text: `${count} moved to your account` });
    } catch (e) {
      setError(errorText(e));
      setMoving(false);
    }
  }

  return (
    <section aria-label="Move your notes" className="mx-3 mt-3 rounded-box bg-brand-tint p-3 text-sm leading-5">
      <p>
        {count} from before you had an account {diary.projects.length === 1 ? "is" : "are"} still only in this browser.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-danger">
          {error}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap gap-1">
        <button
          type="button"
          disabled={moving}
          onClick={move}
          className="h-9 rounded-lg bg-brand px-3 font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-60"
        >
          {moving ? "Moving…" : "Move to account"}
        </button>
        <button
          type="button"
          disabled={moving}
          onClick={() => setDiary(null)}
          className="h-9 rounded-lg px-2 font-medium transition-colors hover:bg-sheet"
        >
          Not now
        </button>
      </div>
    </section>
  );
}
