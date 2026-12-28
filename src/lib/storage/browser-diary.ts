import { openDB } from "idb";
import type { Backup } from "@/lib/schemas";

/**
 * Before accounts, the diary lived in this browser's own database. This only reads it, so the old
 * copy is never changed or deleted.
 */
const NAME = "kaamdiary";
const MOVED = "kaamdiary.movedToAccount";

export async function readBrowserDiary(): Promise<Backup | null> {
  if (localStorage.getItem(MOVED)) return null;
  // Opening a database that doesn't exist would create it, so look first.
  const databases = await indexedDB.databases();
  if (!databases.some((database) => database.name === NAME)) return null;

  const database = await openDB(NAME);
  try {
    const tx = database.transaction(["projects", "notes", "todos", "questions"]);
    const [projects, notes, todos, questions] = await Promise.all([
      tx.objectStore("projects").getAll(),
      tx.objectStore("notes").getAll(),
      tx.objectStore("todos").getAll(),
      tx.objectStore("questions").getAll(),
    ]);
    if (!projects.length) return null;
    return { app: "kaamdiary", version: 1, exportedAt: new Date().toISOString(), projects, notes, todos, questions };
  } finally {
    database.close();
  }
}

/** Remembers that it was moved, so it is not offered again to this or another account. */
export const markBrowserDiaryMoved = () => localStorage.setItem(MOVED, new Date().toISOString());
