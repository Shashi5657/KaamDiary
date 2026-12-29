import { expect, type APIRequestContext } from "@playwright/test";
import { guestTest, ORIGIN, randomIp, signUp, test } from "./helpers";

const headers = { origin: ORIGIN };
const bodies = {
  notes: { kind: "simple", title: "", body: "secret note" },
  todos: { text: "secret to-do", term: "short", done: false, due: "2026-12-29" },
  questions: { text: "secret question", askTo: "" },
} as const;
const sections = Object.keys(bodies) as (keyof typeof bodies)[];

async function fill(request: APIRequestContext) {
  const project = await (await request.post("/api/projects", { headers, data: { title: "Secret", description: "" } })).json();
  const items: Record<string, { id: string }> = {};
  for (const section of sections)
    items[section] = await (await request.post(`/api/projects/${project.id}/${section}`, { headers, data: bodies[section] })).json();
  return { project, items };
}
const everything = async (request: APIRequestContext) => {
  const { exportedAt: _, ...rest } = await (await request.get("/api/backup")).json();
  return rest;
};

test("one user can't read, change or delete another user's data", async ({ request: _r, context, browser }) => {
  const mine = context.request;
  const { project, items } = await fill(mine);
  const before = await everything(mine);
  expect(before.projects).toHaveLength(1);

  const stranger = await browser.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  await signUp(stranger);
  const them = stranger.request;

  expect(await (await them.get("/api/projects")).json()).toEqual([]);
  expect(await (await mine.get("/api/agenda?until=2026-12-29")).json()).toHaveLength(1);
  expect(await (await them.get("/api/agenda?until=2026-12-29")).json()).toEqual([]);
  expect((await them.patch(`/api/projects/${project.id}`, { headers, data: { title: "Stolen" } })).status()).toBe(404);
  await them.delete(`/api/projects/${project.id}`, { headers });
  for (const section of sections) {
    const item = `/api/items/${section}/${items[section].id}`;
    expect(await (await them.get(`/api/projects/${project.id}/${section}`)).json()).toEqual([]);
    expect((await them.post(`/api/projects/${project.id}/${section}`, { headers, data: bodies[section] })).status()).toBe(404);
    expect((await them.patch(item, { headers, data: bodies[section] })).status()).toBe(404);
    // "Undo" must not be a way in either
    expect((await them.put(item, { headers, data: items[section] })).status()).toBe(404);
    await them.delete(item, { headers });
  }
  // Restoring a backup with the same ids makes the stranger's own copy and leaves mine alone
  const copy = { ...before, exportedAt: "", projects: [{ ...before.projects[0], title: "Copy", updatedAt: Date.now() + 1000 }] };
  expect((await them.post("/api/backup", { headers, data: copy })).status()).toBe(200);
  expect((await everything(them)).projects[0].title).toBe("Copy");

  expect(await everything(mine)).toEqual(before);
  await stranger.close();
});

guestTest("signed-out requests get nothing", async ({ request }) => {
  const calls = [
    ["GET", "/api/projects"], ["POST", "/api/projects"], ["PATCH", "/api/projects/x"], ["DELETE", "/api/projects/x"],
    ["GET", "/api/projects/x/notes"], ["POST", "/api/projects/x/notes"], ["PATCH", "/api/items/notes/x"],
    ["PUT", "/api/items/notes/x"], ["DELETE", "/api/items/notes/x"], ["GET", "/api/agenda?until=2026-12-29"], ["GET", "/api/backup"], ["POST", "/api/backup"], ["POST", "/api/demo"],
  ];
  for (const [method, url] of calls) {
    const response = await request.fetch(url, { method, headers, data: method === "GET" ? undefined : {} });
    expect(response.status(), `${method} ${url}`).toBe(401);
  }
});

test("another website can't use the visitor's cookie to change data", async ({ context }) => {
  const mine = context.request;
  const data = { title: "From elsewhere", description: "" };
  for (const bad of [{ origin: "http://localhost:3000" }, { origin: "https://evil.example" }, { origin: "null" }, {}])
    expect((await mine.post("/api/projects", { headers: bad as Record<string, string>, data })).status()).toBe(403);
  expect(await (await mine.get("/api/projects")).json()).toEqual([]);
});

test("wrong data is refused with a clear message", async ({ context }) => {
  const mine = context.request;
  const { project, items } = await fill(mine);
  const before = await everything(mine);
  const todo = `/api/items/todos/${items.todos.id}`;
  const status = async (work: Promise<{ status(): number }>) => (await work).status();
  expect(await status(mine.post("/api/projects", { headers, data: { title: "  ", description: "" } }))).toBe(400);
  expect(await status(mine.post("/api/projects", { headers: { ...headers, "content-type": "application/json" }, data: "{oops" }))).toBe(400);
  expect(await status(mine.patch(todo, { headers, data: { term: "someday" } }))).toBe(400);
  expect(await status(mine.get(`/api/projects/${project.id}/constructor`))).toBe(404);
  expect(await status(mine.post("/api/backup", { headers, data: { app: "other" } }))).toBe(400);
  // Fields that aren't the user's to set are ignored
  const answer = await (await mine.patch(todo, { headers, data: { text: "secret to-do", userId: "x", id: "y", projectId: "z" } })).json();
  expect(answer).toMatchObject({ id: items.todos.id, projectId: project.id });
  expect(answer).not.toHaveProperty("userId");
  expect({ ...(await everything(mine)), todos: before.todos }).toEqual(before);
});

test("the session cookie is hidden from scripts", async ({ context, page }) => {
  const cookie = (await context.cookies()).find((c) => c.name.includes("session_token"));
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  await page.goto("/");
  expect(await page.evaluate(() => document.cookie)).not.toContain("session_token");
});

test("restoring an older backup keeps newer edits", async ({ context }) => {
  const mine = context.request;
  const { items } = await fill(mine);
  const old = await (await mine.get("/api/backup")).json();
  await mine.patch(`/api/items/todos/${items.todos.id}`, { headers, data: { text: "Newer" } });
  await mine.delete(`/api/items/notes/${items.notes.id}`, { headers });
  await mine.post("/api/backup", { headers, data: old });
  const now = await everything(mine);
  expect(now.todos[0].text).toBe("Newer");
  expect(now.notes).toHaveLength(1);
});

test("changing one thing about a project leaves the rest, and old backups still work", async ({ context }) => {
  const mine = context.request;
  const { project } = await fill(mine);
  const url = `/api/projects/${project.id}`;
  await mine.patch(url, { headers, data: { pinned: true, archived: true, color: "teal" } });
  const answer = await (await mine.patch(url, { headers, data: { title: "Renamed" } })).json();
  expect(answer).toMatchObject({ title: "Renamed", pinned: true, archived: true, color: "teal" });
  expect((await mine.patch(url, { headers, data: { color: "red; background: url(x)" } })).status()).toBe(400);

  // A backup from before projects had a color, a pin and an archive, and to-dos a due date
  const old = { app: "kaamdiary", version: 1, exportedAt: "", notes: [], todos: [{ id: "t", projectId: "old", text: "Old one", term: "short", done: true, createdAt: 1, updatedAt: 1 }], questions: [], projects: [{ id: "old", title: "Old", description: "", createdAt: 1, updatedAt: 1 }] };
  expect((await mine.post("/api/backup", { headers, data: old })).status()).toBe(200);
  const list = await (await mine.get("/api/projects")).json();
  expect(list.find((p: { id: string }) => p.id === "old")).toMatchObject({ color: null, pinned: false, archived: false, openTodos: 0, due: 0 });
  expect(await (await mine.get("/api/projects/old/todos")).json()).toMatchObject([{ text: "Old one", due: null }]);
  expect(list.find((p: { id: string }) => p.id === project.id)).toMatchObject({ notes: 1, openTodos: 1, questions: 1 });
});
