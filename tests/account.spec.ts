import { expect } from "@playwright/test";
import { addProject, addTodo, guestTest, openAccount, openSection, ORIGIN, panel, PASSWORD, randomIp, test } from "./helpers";

guestTest("sign up, sign out, sign in again and find the same data", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();

  const email = `me-${Date.now()}-${Math.random()}@example.test`;
  await page.getByLabel("Email").click();
  await page.keyboard.type(email);
  await page.getByLabel("Password", { exact: true }).click();
  await page.keyboard.type("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/sign-up$/); // too short, so nothing happens
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("http://localhost:4701/");

  await addProject(page, "Work");
  await addTodo(page, "Still here later");
  await page.goto("/");
  await openAccount(page);
  await expect(page.getByText(email).last()).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goBack().catch(() => {});
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);

  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert").first()).toContainText(/invalid email or password/i);
  expect(page.url()).not.toContain("wrong-password");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.keyboard.press("Enter");
  await page.getByRole("main").getByRole("link", { name: "Work" }).click();
  await openSection(page, "To-dos");
  await expect(page.getByRole("checkbox", { name: "Still here later" })).toBeVisible();

  await page.goto("/sign-in"); // already signed in
  await expect(page).toHaveURL("http://localhost:4701/");
});

guestTest("many wrong passwords are slowed down", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.test");
  for (let i = 0; i < 4; i++) {
    await page.getByLabel("Password", { exact: true }).fill(`guess-number-${i}`);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  }
  await expect(page.getByText("Too many tries")).toBeVisible();
});

test("signed out in another tab: the typed text stays and can be saved after signing in", async ({ page, context, email }) => {
  await addProject(page, "Work");
  await openSection(page, "Questions");
  await page.getByRole("textbox", { name: "New question" }).fill("Do not lose me");
  await context.clearCookies();
  await panel(page, "Questions").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByText("You are signed out").first()).toBeVisible();
  await expect(page.getByRole("textbox", { name: "New question" })).toHaveValue("Do not lose me");

  const other = await context.newPage();
  await other.goto("/sign-in");
  await other.getByLabel("Email").fill(email);
  await other.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await other.keyboard.press("Enter");
  await expect(other).toHaveURL("http://localhost:4701/");
  await panel(page, "Questions").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Do not lose me" })).toBeVisible();
});

guestTest("a cookie from an old session never gets in the way of signing in", async ({ playwright }) => {
  const headers = { origin: ORIGIN };
  const email = `${randomIp()}@example.test`;
  for (const [path, data] of [
    ["sign-up/email", { email, password: PASSWORD, name: "Test" }],
    ["sign-in/email", { email, password: PASSWORD }],
    ["sign-in/anonymous", {}],
  ] as const) {
    const first = await playwright.request.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
    await first.post("/api/auth/sign-in/anonymous", { headers, data: {} });
    const old = await first.storageState();
    await first.post("/api/auth/sign-out", { headers, data: {} }); // the session is gone, but "old" still has its cookie
    await first.dispose();

    const back = await playwright.request.newContext({ baseURL: ORIGIN, storageState: old, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
    expect((await back.get("/api/projects")).status()).toBe(401);
    expect((await back.post(`/api/auth/${path}`, { headers, data })).status()).toBe(200);
    expect((await back.get("/api/projects")).status(), path).toBe(200);
    await back.dispose();
  }
});

test("the diary from before accounts can be moved into the account, once", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("button", { name: "New project" })).toBeVisible();
  await expect(page.getByText("still only in this browser")).toHaveCount(0);
  // Looking for an old diary must not create one
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);

  // The same database that phase 1 made
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("kaamdiary", 1);
        open.onupgradeneeded = () => {
          open.result.createObjectStore("projects", { keyPath: "id" });
          for (const name of ["notes", "todos", "questions"])
            open.result.createObjectStore(name, { keyPath: "id" }).createIndex("projectId", "projectId");
        };
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const tx = open.result.transaction(["projects", "notes", "todos", "questions"], "readwrite");
          const base = { createdAt: 1766900000123, updatedAt: 1766900000456 };
          tx.objectStore("projects").add({ ...base, id: "p1", title: "Old project", description: "" });
          tx.objectStore("notes").add({ ...base, id: "n1", projectId: "p1", kind: "markdown", title: "Old note", body: "**hi**" });
          tx.objectStore("todos").add({ ...base, id: "t1", projectId: "p1", text: "Old to-do", term: "long", done: true });
          tx.objectStore("questions").add({ ...base, id: "q1", projectId: "p1", text: "Old question", askTo: "" });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await page.getByRole("button", { name: "Move to account" }).click();
  await page.getByRole("main").getByRole("link", { name: "Old project" }).click();
  await openSection(page, "Notes");
  await expect(page.getByRole("button", { name: "Open note: Old note" })).toBeVisible();
  await openSection(page, "To-dos");
  await page.getByRole("radio", { name: /Long term/ }).check({ force: true });
  await page.getByRole("button", { name: /^Completed/ }).click();
  await expect(page.getByRole("checkbox", { name: "Old to-do" })).toHaveAttribute("aria-checked", "true");
  await openSection(page, "Questions");
  await expect(page.getByText("Old question")).toBeVisible();

  const saved = await (await page.request.get("/api/backup")).json();
  expect(saved.todos).toEqual([
    { id: "t1", projectId: "p1", text: "Old to-do", term: "long", done: true, due: null, createdAt: 1766900000123, updatedAt: 1766900000456 },
  ]);
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("link", { name: "Old project" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Move to account" })).toHaveCount(0);
  // The old copy is still in the browser
  expect(await page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name))).toEqual(["kaamdiary"]);
});
