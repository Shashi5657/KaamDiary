import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { openSection, openSidebar, ORIGIN, panel, projectOption, test } from "./helpers";

// The app must stay easy to use when there is a lot in it.

const HOUR = 3_600_000;

async function seed(request: APIRequestContext, { projects = 1, short = 0, long = 0, done = 0, askTo = [] as string[] }) {
  const now = Date.now();
  const saved = (i: number) => ({ createdAt: now - i * HOUR, updatedAt: now - i * HOUR });
  const many = (n: number, make: (i: number) => object) => Array.from({ length: n }, (_, i) => make(i + 1));
  const todo = (term: string, isDone: boolean) => (i: number) => ({
    ...saved(i), id: `${term}${isDone}${i}`, projectId: "p1", text: `${isDone ? "Finished" : term} thing ${i}`, term, done: isDone,
  });
  const data = {
    app: "kaamdiary", version: 1, exportedAt: "", notes: [],
    projects: many(projects, (i) => ({ ...saved(i * 24), id: `p${i}`, title: `Project ${String(i).padStart(2, "0")}`, description: i === 30 ? "warehouse labels" : "" })),
    todos: [...many(short, todo("short", false)), ...many(long, todo("long", false)), ...many(done, todo("short", true))],
    questions: askTo.map((name, i) => ({ ...saved(i), id: `q${i}`, projectId: "p1", text: `Question ${i}`, askTo: name })),
  };
  expect((await request.post("/api/backup", { headers: { origin: ORIGIN }, data })).status()).toBe(200);
}

const sidebar = (page: Page) => page.getByRole("navigation", { name: "Projects" });

test("40 projects: a short sidebar, search, pin and archive", async ({ page, context }) => {
  await seed(context.request, { projects: 40 });
  await page.goto("/");
  const list = page.getByRole("main").getByRole("list", { name: "Projects" });
  await expect(list.getByRole("listitem")).toHaveCount(40);
  await openSidebar(page);
  await expect(sidebar(page).getByRole("link", { name: /^Project/ })).toHaveCount(8);
  await expect(sidebar(page).getByRole("link", { name: "See 32 more" })).toBeVisible();

  // Search finds an old one by its description, and Enter opens it
  await sidebar(page).getByRole("button", { name: /Search projects/ }).click();
  await page.keyboard.type("lab ware");
  await expect(page.getByRole("option", { name: "Project 30" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Project 30" })).toBeVisible();
  await openSidebar(page);
  await expect(sidebar(page).getByRole("link", { name: "Project 30" })).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");

  await page.getByRole("main").getByRole("button", { name: "Pin to sidebar" }).first().click();
  await expect(page.getByRole("main").getByRole("button", { name: "Pin to sidebar" }).first()).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(list.getByRole("listitem").first()).toContainText("Project 30"); // pinned come first
  await openSidebar(page);
  await expect(sidebar(page).getByRole("region", { name: "Pinned" }).getByRole("link")).toHaveCount(1);
  await sidebar(page).getByRole("link", { name: "Project 02" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Project 02" })).toBeVisible();
  await projectOption(page, "Archive project");
  await expect(page.getByText("This project is archived.")).toBeVisible();
  await page.goto("/");
  await expect(list.getByRole("listitem")).toHaveCount(39);
  await page.locator("label", { hasText: "Archived" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await list.getByRole("link", { name: "Project 02" }).click();
  await page.getByRole("button", { name: "Move back to active" }).click();
  await expect(page.getByText("This project is archived.")).toHaveCount(0);

  await page.goto("/");
  await page.getByRole("searchbox", { name: "Filter projects" }).fill("zzz");
  await expect(page.getByText("No active project matches “zzz”")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(40);
});

test("Ctrl+K: arrow keys choose, a new name makes a project, and it never covers unsaved text", async ({ page, context }) => {
  await seed(context.request, { projects: 3 });
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("list", { name: "Projects" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Project 02" })).toBeVisible();

  // The best match is first: "3" is at the start of a word in one, and nowhere in the others
  await page.keyboard.press("Control+k");
  await page.keyboard.type("project 03");
  await expect(page.getByRole("option").first()).toContainText("Project 03");
  await page.keyboard.press("Escape");

  await page.keyboard.press("Control+k");
  await page.keyboard.type("Garden");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Title")).toHaveValue("Garden");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox", { name: "Search projects" })).toHaveCount(0);
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Garden" })).toBeVisible();
});

test("120 short and 30 long to-dos: parts, search, and finished ones out of the way", async ({ page, context }) => {
  await seed(context.request, { short: 120, long: 30, done: 60 });
  await page.goto("/p/p1?tab=todos");
  const section = panel(page, "To-dos");
  const rows = section.getByRole("list", { name: "To-dos" }).getByRole("listitem");
  await expect(rows).toHaveCount(50);
  await expect(page.getByRole("tab", { name: /To-dos/ })).toContainText("150");
  await section.getByRole("button", { name: "Show 50 more (70 left)" }).click();
  await expect(rows).toHaveCount(100);
  await expect(section.getByRole("button", { name: "Completed 60" })).toBeVisible();
  await expect(section.getByText("Finished thing 1", { exact: true })).toHaveCount(0);

  // Search looks through all of them, not only the ones on screen
  const search = section.getByRole("searchbox", { name: "Search to-dos" });
  await search.fill("thing 117");
  await expect(rows).toHaveCount(1);
  await search.fill("long thing 7");
  await section.getByRole("button", { name: "See 3 in Long term" }).click();
  await expect(rows).toHaveCount(3); // 7, 17 and 27
  await search.fill("");
  await expect(rows).toHaveCount(30);

  // The number on the tab follows
  await rows.first().getByRole("checkbox").click();
  await expect(page.getByRole("tab", { name: /To-dos/ })).toContainText("149");
  await expect(rows).toHaveCount(30); // still in its place
});

test("questions can be shown for one person", async ({ page, context }) => {
  await seed(context.request, { askTo: ["Priya", "Client", "priya ", ""] });
  await page.goto("/p/p1?tab=questions");
  const section = panel(page, "Questions");
  await section.getByRole("button", { name: "Priya 2" }).click();
  await expect(section.getByRole("listitem")).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await section.getByRole("button", { name: "Delete question" }).first().click();
    await expect(section.getByRole("listitem")).not.toHaveCount(i ? 1 : 2);
  }
  await expect(section.getByRole("listitem")).toHaveCount(2); // nobody left to filter by, so everyone is shown
});

test("tabs: arrow keys, the address and the last tab are remembered", async ({ page, context }) => {
  await seed(context.request, { projects: 2 });
  await page.goto("/p/p1");
  await expect(page.getByRole("tab", { name: /To-dos/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("No short term to-dos yet")).toBeVisible();
  await page.getByRole("tab", { name: /To-dos/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("No notes yet")).toBeVisible();
  await expect(page.getByText("No short term to-dos yet")).toBeHidden();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("No questions waiting")).toBeVisible();
  await expect(page).toHaveURL(/\?tab=questions$/);
  await page.reload();
  await expect(page.getByText("No questions waiting")).toBeVisible();
  await page.goto("/p/p2");
  await expect(page.getByText("No questions waiting")).toBeVisible();
  await openSection(page, "Notes");
  await expect(page.getByRole("button", { name: "Add note" })).toBeVisible();
});
