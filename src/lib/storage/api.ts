import { dayOf } from "@/lib/dates";
import type { SectionName } from "@/lib/schemas";
import type { Collection, DiaryStore } from "./types";

const SIGNED_OUT = "You are signed out. Sign in again in a new tab, then come back here. Your text stays.";

async function call<Result>(method: string, path: string, body?: unknown): Promise<Result> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("KaamDiary can't be reached. Check that it is running and you are online.");
  }
  if (response.status === 401) throw new Error(SIGNED_OUT);
  if (response.status === 413) throw new Error("This is too big to save in one go.");
  const answer = await response.json().catch(() => null);
  if (!response.ok) throw new Error(answer?.message ?? "The server had a problem. Please try again.");
  return answer as Result;
}

const part = encodeURIComponent;

function collection<Item extends { id: string }, Input>(section: SectionName): Collection<Item, Input> {
  return {
    list: (projectId) => call("GET", `projects/${part(projectId)}/${section}`),
    create: (projectId, input) => call("POST", `projects/${part(projectId)}/${section}`, input),
    update: (id, changes) => call("PATCH", `items/${section}/${part(id)}`, changes),
    remove: (id) => call("DELETE", `items/${section}/${part(id)}`),
    restore: (item) => call("PUT", `items/${section}/${part(item.id)}`, item),
  };
}

/** Keeps the diary in the signed-in user's account. */
export const apiStore: DiaryStore = {
  projects: {
    list: () => call("GET", `projects?today=${dayOf(new Date())}`),
    create: (input) => call("POST", "projects", input),
    update: (id, changes) => call("PATCH", `projects/${part(id)}`, changes),
    remove: (id) => call("DELETE", `projects/${part(id)}`),
  },
  notes: collection("notes"),
  todos: collection("todos"),
  questions: collection("questions"),
  agenda: (until) => call("GET", `agenda?until=${until}`),
  startDemo: (today) => call("POST", "demo", { today }),
  exportAll: () => call("GET", "backup"),
  importAll: (backup) => call("POST", "backup", backup),
};
