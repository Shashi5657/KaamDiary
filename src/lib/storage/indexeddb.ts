import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Note, Project, Question, Todo } from "@/lib/types";
import type { Collection, DiaryStore } from "./types";

interface DiaryDB extends DBSchema {
  projects: { key: string; value: Project };
  notes: { key: string; value: Note; indexes: { projectId: string } };
  todos: { key: string; value: Todo; indexes: { projectId: string } };
  questions: { key: string; value: Question; indexes: { projectId: string } };
}

const SECTIONS = ["notes", "todos", "questions"] as const;
const ALL = ["projects", ...SECTIONS] as const;

let connection: Promise<IDBPDatabase<DiaryDB>> | null = null;

function db() {
  connection ??= openDB<DiaryDB>("kaamdiary", 1, {
    upgrade(database) {
      database.createObjectStore("projects", { keyPath: "id" });
      for (const name of SECTIONS) {
        database.createObjectStore(name, { keyPath: "id" }).createIndex("projectId", "projectId");
      }
    },
    terminated() {
      connection = null;
    },
  }).catch((error) => {
    connection = null; // let the next call try again
    throw error;
  });
  return connection;
}

const newestFirst = (a: { createdAt: number }, b: { createdAt: number }) => b.createdAt - a.createdAt;

function newId() {
  // randomUUID only exists on https and localhost, so fall back for plain http.
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
}

function stamp() {
  const now = Date.now();
  return { id: newId(), createdAt: now, updatedAt: now };
}

const GONE = "This was already deleted, maybe in another tab.";

type SectionItem = { notes: Note; todos: Todo; questions: Question };

function collection<Name extends (typeof SECTIONS)[number]>(
  name: Name,
): Collection<SectionItem[Name], Omit<SectionItem[Name], "id" | "projectId" | "createdAt" | "updatedAt">> {
  type Item = SectionItem[Name];
  return {
    async list(projectId) {
      const items = (await (await db()).getAllFromIndex(name, "projectId", IDBKeyRange.only(projectId))) as Item[];
      return items.sort(newestFirst);
    },
    async create(projectId, input) {
      const item = { ...input, ...stamp(), projectId } as Item;
      const tx = (await db()).transaction(["projects", name], "readwrite");
      const project = await tx.objectStore("projects").get(projectId);
      if (project) await tx.objectStore(name).add(item);
      await tx.done;
      if (!project) throw new Error("This project was deleted, so nothing can be added to it.");
      return item;
    },
    async update(id, changes) {
      const tx = (await db()).transaction(name, "readwrite");
      const old = await tx.store.get(id);
      const next = old && ({ ...old, ...changes, updatedAt: Date.now() } as Item);
      if (next) await tx.store.put(next);
      await tx.done;
      if (!next) throw new Error(GONE);
      return next;
    },
    async remove(id) {
      await (await db()).delete(name, id);
    },
    async restore(item) {
      await (await db()).put(name, item);
    },
  };
}

export const indexedDbStore: DiaryStore = {
  projects: {
    async list() {
      return (await (await db()).getAll("projects")).sort(newestFirst);
    },
    async create(input) {
      const project = { ...input, ...stamp() };
      await (await db()).add("projects", project);
      // Ask the browser not to clear this data when the disk is nearly full.
      void navigator.storage?.persist?.().catch(() => {});
      return project;
    },
    async update(id, changes) {
      const tx = (await db()).transaction("projects", "readwrite");
      const old = await tx.store.get(id);
      const next = old && { ...old, ...changes, updatedAt: Date.now() };
      if (next) await tx.store.put(next);
      await tx.done;
      if (!next) throw new Error(GONE);
      return next;
    },
    async remove(id) {
      // One transaction: either everything in the project goes, or nothing does.
      const tx = (await db()).transaction(ALL, "readwrite");
      await tx.objectStore("projects").delete(id);
      for (const name of SECTIONS) {
        const store = tx.objectStore(name);
        for (const key of await store.index("projectId").getAllKeys(id)) await store.delete(key);
      }
      await tx.done;
    },
  },
  notes: collection("notes"),
  todos: collection("todos"),
  questions: collection("questions"),

  async exportAll() {
    const tx = (await db()).transaction(ALL, "readonly");
    const [projects, notes, todos, questions] = await Promise.all([
      tx.objectStore("projects").getAll(),
      tx.objectStore("notes").getAll(),
      tx.objectStore("todos").getAll(),
      tx.objectStore("questions").getAll(),
    ]);
    return { app: "kaamdiary", version: 1, exportedAt: new Date().toISOString(), projects, notes, todos, questions };
  },

  async importAll(backup) {
    const tx = (await db()).transaction(ALL, "readwrite");
    for (const name of ALL) {
      const store = tx.objectStore(name);
      for (const item of backup[name]) {
        const mine = await store.get(item.id);
        if (!mine || mine.updatedAt < item.updatedAt) await store.put(item as never);
      }
    }
    await tx.done;
  },
};
