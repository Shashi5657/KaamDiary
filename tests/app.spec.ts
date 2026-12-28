import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { addNote, addProject, addTodo, openSection } from "./helpers";

const problems: string[] = [];
test.beforeEach(({ page }) => {
  problems.length = 0;
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

test("project: add, edit, reload, delete with everything inside", async ({ page }) => {
  await addProject(page, "Website", "For the client");
  await expect(page.getByText("For the client")).toBeVisible();
  await addTodo(page, "Inside the project");

  await page.getByRole("button", { name: "Edit project" }).click();
  await page.getByLabel("Title").fill("New website");
  await page.getByLabel(/Description/).fill("");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "New website" })).toBeVisible();
  await expect(page.getByText("For the client")).toHaveCount(0);

  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Delete project" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete project" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "New website" })).toHaveCount(0);

  const left = await page.evaluate(
    () =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open("kaamdiary");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const count = open.result.transaction("todos").objectStore("todos").count();
          count.onsuccess = () => resolve(count.result);
        };
      }),
  );
  expect(left).toBe(0);
});

test("a project needs a title", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.keyboard.type("   ");
  await expect(page.getByRole("button", { name: "Add project" })).toBeDisabled();
});

test("to-dos: both kinds, done, undone, edit, delete, undo, reload", async ({ page }) => {
  await addProject(page, "Work");
  await addTodo(page, "Fix the filter");
  await addTodo(page, "Learn Docker", "Long term");
  const section = page.getByRole("region", { name: "To-dos" });
  const fix = section.getByRole("checkbox", { name: "Fix the filter" });
  const words = section.getByText("Fix the filter", { exact: true });
  const dot = fix.locator("span").first();

  await expect(words).not.toHaveCSS("text-decoration-line", "line-through");
  await fix.click();
  await expect(fix).toHaveAttribute("aria-checked", "true");
  await expect(words).toHaveCSS("text-decoration-line", "line-through");
  await expect(dot).toHaveCSS("background-color", "rgb(13, 107, 85)");

  await page.reload();
  await openSection(page, "To-dos");
  await expect(fix).toHaveAttribute("aria-checked", "true");
  await fix.click();
  await expect(fix).toHaveAttribute("aria-checked", "false");
  await expect(words).not.toHaveCSS("text-decoration-line", "line-through");

  // Edit the text and move it to long term
  await section.getByRole("button", { name: "Edit to-do" }).first().click();
  await page.keyboard.type(" on orders"); // the caret starts at the end
  await section.getByRole("listitem").locator("label", { hasText: "Long term" }).click();
  await section.getByRole("button", { name: "Save", exact: true }).click();
  await expect(section.getByRole("checkbox", { name: "Fix the filter on orders" })).toBeVisible();
  await expect(section.getByRole("heading", { name: /Short term/ })).toHaveCount(0);
  await expect(section.getByRole("heading", { name: /Long term/ })).toContainText("2 left");

  const docker = section.getByRole("listitem").filter({ hasText: "Learn Docker" });
  await docker.getByRole("button", { name: "Delete to-do" }).click();
  await expect(docker).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(docker).toBeVisible();
  await docker.getByRole("button", { name: "Delete to-do" }).click();
  await page.reload();
  await openSection(page, "To-dos");
  await expect(section.getByRole("checkbox", { name: "Fix the filter on orders" })).toBeVisible();
  await expect(docker).toHaveCount(0);
});

test("questions: add with Enter, edit, cancel, delete, reload", async ({ page }) => {
  await addProject(page, "Work");
  await openSection(page, "Questions");
  const section = page.getByRole("region", { name: "Questions" });
  await section.getByRole("textbox", { name: "New question" }).click();
  await page.keyboard.type("Which plan do we use?");
  await section.getByLabel("Who to ask").click();
  await page.keyboard.type("the client");
  await page.keyboard.press("Enter");
  await expect(section.getByText("Ask the client")).toBeVisible();

  await section.getByRole("button", { name: "Edit question" }).click();
  await page.keyboard.type(" not saved");
  await section.getByRole("button", { name: "Cancel" }).click();
  await expect(section.getByText("Which plan do we use?", { exact: true })).toBeVisible();

  await section.getByRole("button", { name: "Edit question" }).click();
  await page.keyboard.type(" Free or paid?");
  await page.keyboard.press("Enter");
  await page.reload();
  await openSection(page, "Questions");
  await expect(section.getByText("Which plan do we use? Free or paid?")).toBeVisible();

  await section.getByRole("button", { name: "Delete question" }).click();
  await expect(section.getByText("No questions waiting.")).toBeVisible();
  await page.reload();
  await openSection(page, "Questions");
  await expect(section.getByText("No questions waiting.")).toBeVisible();
});

test("notes: both kinds, preview, edit, unsaved warning, delete, reload", async ({ page }) => {
  await addProject(page, "Work");
  await addNote(page, "Simple", "", "Plain **stars** stay\nSecond line");
  await addNote(page, "Markdown", "Steps", "# Big\n\n- one\n- **two**");
  const section = page.getByRole("region", { name: "Notes" });
  await expect(section.getByText("Plain **stars** stay")).toBeVisible();
  await expect(section.locator("strong", { hasText: "two" })).toBeVisible();

  await page.reload();
  await section.getByRole("button", { name: "Open note: Steps" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator("h1", { hasText: "Big" })).toBeVisible();
  await dialog.getByRole("button", { name: "Edit" }).click();
  await page.keyboard.type("\n- three"); // markdown continues at the end of the text
  await dialog.locator("label", { hasText: "Preview" }).click();
  await expect(dialog.getByRole("listitem").filter({ hasText: "three" })).toBeVisible();

  // Escape must not lose the text
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(dialog.getByText("Leave without saving?")).toBeVisible();
  await dialog.getByRole("button", { name: "Keep writing" }).click();
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(section.getByRole("listitem").filter({ hasText: "three" }).first()).toBeVisible();

  await section.getByRole("button", { name: "Open note: Steps" }).click();
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(section.getByRole("button", { name: "Open note: Steps" })).toHaveCount(0);
  await page.reload();
  await expect(section.getByRole("button", { name: /Open note: Plain/ })).toBeVisible();
  await expect(section.getByRole("button", { name: "Open note: Steps" })).toHaveCount(0);
});

test("markdown from a note can't run scripts", async ({ page }) => {
  await addProject(page, "Work");
  await addNote(
    page,
    "Markdown",
    "Attack",
    [
      "<script>window.hacked = 1</script>",
      '<img src=x onerror="window.hacked = 1">',
      '<svg onload="window.hacked = 1"></svg>',
      "[one](javascript:window.hacked=1) [two](JaVaScRiPt:window.hacked=1) [three](data:text/html,<script>1</script>)",
      "[four](java&#115;cript:window.hacked=1) <javascript:window.hacked=1>",
      "[safe](https://example.com)",
    ].join("\n\n"),
  );
  await page.getByRole("button", { name: "Open note: Attack" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByText("one", { exact: true }).click();
  await expect(page.locator(".md :is(script, img, svg, iframe)")).toHaveCount(0);
  const links = await dialog.locator(".md a").evaluateAll((all) => all.map((a) => a.getAttribute("href") ?? ""));
  expect(links.filter(Boolean)).toEqual(["https://example.com"]);
  expect(await page.evaluate(() => (window as unknown as { hacked?: number }).hacked)).toBeUndefined();
});

test("backup: download, restore in an empty browser, refuse a wrong file", async ({ page, browser }, info) => {
  await addProject(page, "Work");
  await addTodo(page, "Keep me safe");
  await page.goto("/");
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download backup" }).click(),
  ]);
  const text = await readFile(await download.path(), "utf8");

  const other = await (await browser.newContext({ ...info.project.use })).newPage();
  await other.goto("http://localhost:4701/");
  await other.getByLabel("Backup file").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"a":1}') });
  await expect(other.getByText("not a KaamDiary backup")).toBeVisible();
  await other.getByLabel("Backup file").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await other.getByRole("link", { name: "Work" }).click();
  await openSection(other, "To-dos");
  await expect(other.getByRole("checkbox", { name: "Keep me safe" })).toBeVisible();
  await other.context().close();
});

test("long text never makes the page scroll sideways", async ({ page }) => {
  const long = "x".repeat(110);
  await addProject(page, long, long);
  await addTodo(page, long);
  await addNote(page, "Markdown", long, `\`\`\`\n${long.repeat(3)}\n\`\`\`\n\n| a | b |\n|---|---|\n| ${long} | ${long} |`);
  for (const name of ["Notes", "To-dos", "Questions"] as const) {
    await openSection(page, name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test("half-typed text stays when switching sections", async ({ page }) => {
  await addProject(page, "Work");
  await openSection(page, "To-dos");
  await page.getByRole("textbox", { name: "New to-do" }).click();
  await page.keyboard.type("half a thought");
  await openSection(page, "Questions");
  await openSection(page, "To-dos");
  await expect(page.getByRole("textbox", { name: "New to-do" })).toHaveValue("half a thought");
});

test("a deleted or wrong project link shows a clear message", async ({ page }) => {
  await page.goto("/p/nope");
  await expect(page.getByText("This project isn't here")).toBeVisible();
});
