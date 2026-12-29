import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { addDays, daysBetween, dayOf, dueText, nextMonday } from "../src/lib/dates";
import { addProject, addTodo, openSidebar, ORIGIN, panel, test } from "./helpers";

const headers = { origin: ORIGIN };
const today = () => dayOf(new Date());

type Seed = { text: string; due?: string | null; term?: "short" | "long"; done?: boolean; project?: string };
async function seed(request: APIRequestContext, todos: Seed[]) {
  const project = (id: string, title: string, archived = false) => ({ id, title, description: "", archived, createdAt: 1, updatedAt: 1 });
  const data = {
    app: "kaamdiary", version: 1, exportedAt: "", notes: [], questions: [],
    projects: [project("a", "Website"), project("b", "Garden"), project("old", "Old work", true)],
    todos: todos.map(({ project = "a", ...t }, i) => ({ term: "short", done: false, due: null, ...t, id: `t${i}`, projectId: project, createdAt: 100 - i, updatedAt: 1 })),
  };
  expect((await request.post("/api/backup", { headers, data })).status()).toBe(200);
}
const list = (page: Page, name: string) => page.getByRole("main").getByRole("list", { name, exact: true });
const todayLink = (page: Page) => page.getByRole("navigation", { name: "Projects" }).getByRole("link", { name: "Today" });

test("days: months, leap years, clock changes and words", async () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  expect(daysBetween("2026-03-01", "2026-04-01")).toBe(31); // clocks change inside this month in many countries
  expect(nextMonday("2026-12-27")).toBe("2026-12-28"); // from a Sunday
  expect(nextMonday("2026-12-28")).toBe("2027-01-04"); // from a Monday
  const say = (due: string) => dueText(due, "2026-12-29");
  expect(["2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2027-01-01", "2027-01-05"].map(say)).toEqual([
    "2 days late", "1 day late", "Today", "Tomorrow", "Friday", "5 Jan 2027",
  ]);
});

test("set, change and remove a due date, and it stays when other things change", async ({ page }) => {
  await addProject(page, "Work");
  await addTodo(page, "Send the invoice");
  const section = panel(page, "To-dos");
  const row = section.getByRole("listitem");
  await row.hover();
  await row.getByRole("button", { name: "Set a due date" }).click();
  await row.getByRole("button", { name: /^Tomorrow/ }).click();
  await expect(row.getByRole("button", { name: /^Due Tomorrow/ })).toBeVisible();

  // Tick, untick and edit the text: the date is still there
  await row.getByRole("checkbox").click();
  await expect(row.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  await row.getByRole("checkbox").click();
  await expect(row.getByRole("checkbox")).toHaveAttribute("aria-checked", "false");
  await row.hover();
  await row.getByRole("button", { name: "Edit to-do" }).click();
  await page.keyboard.type(" now");
  await page.keyboard.press("Enter");
  await expect(row.getByRole("checkbox", { name: "Send the invoice now" })).toBeVisible();
  await page.reload();
  await row.getByRole("button", { name: /^Due Tomorrow/ }).click();

  await row.getByLabel("Another date").fill("2031-05-09");
  await row.getByRole("button", { name: "Set", exact: true }).click();
  await row.getByRole("button", { name: /^Due 9 May 2031/ }).click();
  await row.getByRole("button", { name: "Remove due date" }).click();
  await expect(row.getByRole("button", { name: /^Due/ })).toHaveCount(0);

  // A new to-do can get a date before it is added
  await section.getByRole("button", { name: "Set a due date" }).first().click();
  await section.getByRole("button", { name: /^Today/ }).click();
  await addTodo(page, "Call the bank");
  await expect(row.first().getByRole("button", { name: /^Due Today/ })).toBeVisible();
  const saved = await (await page.request.get("/api/backup")).json();
  expect(Object.fromEntries(saved.todos.map((t: Seed) => [t.text, t.due]))).toEqual({ "Send the invoice now": null, "Call the bank": today() });
});

test("Today: the right groups from all projects, ticking, and the number in the sidebar", async ({ page, context }) => {
  const now = today();
  await seed(context.request, [
    { text: "Late one", due: addDays(now, -3) },
    { text: "Later late one", due: addDays(now, -1), project: "b" },
    { text: "Now, short", due: now },
    { text: "Now, long", due: now, term: "long", project: "b" },
    { text: "In a week", due: addDays(now, 7) },
    { text: "Too far", due: addDays(now, 8) },
    { text: "No date", project: "b" },
    { text: "Big plan", term: "long" },
    { text: "Finished", due: now, done: true },
    { text: "Archived", due: now, project: "old" },
  ]);
  await page.goto("/today");
  await expect(list(page, "Late").getByRole("checkbox")).toHaveCount(2);
  await expect(list(page, "Late").getByRole("listitem").first()).toContainText("Late one"); // the oldest first
  await expect(list(page, "Today").getByRole("checkbox")).toHaveCount(2);
  await expect(list(page, "Next 7 days").getByRole("checkbox")).toHaveCount(1);
  await expect(list(page, "Not planned yet")).toHaveCount(0); // closed at first
  await page.getByRole("button", { name: "Not planned yet 1" }).click();
  await list(page, "Not planned yet").getByRole("button", { name: "Do today" }).click();
  await expect(list(page, "Today").getByRole("checkbox")).toHaveCount(3);
  for (const hidden of ["Too far", "Big plan", "Finished", "Archived"]) await expect(page.getByText(hidden, { exact: true })).toHaveCount(0);

  await openSidebar(page);
  await expect(todayLink(page)).toHaveAttribute("title", "5 due today or late");
  await page.keyboard.press("Escape");

  // All late ones at once, and back again
  await page.getByRole("button", { name: "Move all to today" }).click();
  await expect(list(page, "Late")).toHaveCount(0);
  await expect(list(page, "Today").getByRole("checkbox")).toHaveCount(5);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(list(page, "Late").getByRole("button", { name: /^Due 3 days late/ })).toBeVisible();
  await expect(list(page, "Late").getByRole("button", { name: /^Due 1 day late/ })).toBeVisible();

  // A ticked one stays, crossed out
  const boxes = page.getByRole("region", { name: /^(Late|Today)$/ }).getByRole("checkbox");
  await expect(boxes).toHaveCount(5);
  for (const box of await boxes.all()) {
    await box.click();
    await expect(box).toHaveAttribute("aria-checked", "true");
  }
  await expect(page.getByText("That was everything for today.")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Nothing is due today")).toBeVisible();
});

test("Today: add to a chosen project, open it, and the empty states", async ({ page }) => {
  await page.goto("/today");
  await expect(page.getByText("Your day starts with a project")).toBeVisible();
  await addProject(page, "Zebra");
  await addProject(page, "Apple");
  await page.goto("/today");
  await expect(page.getByText("Nothing is due today")).toBeVisible();
  await page.getByLabel("Project", { exact: true }).selectOption({ label: "Zebra" });
  await page.getByRole("textbox", { name: "New to-do" }).click();
  await page.keyboard.type("Feed the zebra");
  await page.keyboard.press("Enter");
  await expect(list(page, "Today").getByRole("checkbox", { name: "Feed the zebra" })).toBeVisible();
  await list(page, "Today").getByRole("link", { name: "Zebra" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Zebra" })).toBeVisible();
  await expect(panel(page, "To-dos").getByRole("button", { name: /^Due Today/ })).toBeVisible();
});

test("if moving the late ones fails half way, the page shows what is really saved", async ({ page, context }) => {
  const late = addDays(today(), -2);
  await seed(context.request, [{ text: "One", due: late }, { text: "Two", due: late }]);
  await page.goto("/today");
  await page.route("**/api/items/todos/t1", (route) => route.fulfill({ status: 500, json: { message: "The server had a problem." } }));
  await page.getByRole("button", { name: "Move all to today" }).click();
  await expect(page.getByText(/^Not saved/)).toBeVisible();
  await expect(list(page, "Late").getByRole("checkbox", { name: "Two" })).toBeVisible();
  await expect(list(page, "Today").getByRole("checkbox", { name: "One" })).toBeVisible();
});

test("the date menu is never cut off by the screen", async ({ page, context }) => {
  const now = today();
  await seed(context.request, Array.from({ length: 12 }, (_, i) => ({ text: `Thing ${i}`, due: i % 2 ? addDays(now, 3) : addDays(now, -1) })));
  await page.goto("/today");
  const buttons = page.getByRole("button", { name: /^Due/ });
  await expect(buttons).toHaveCount(13); // 12 and the one in the add box
  for (const button of [buttons.first(), buttons.nth(1), buttons.last()]) {
    await button.click();
    const remove = page.getByRole("button", { name: "Remove due date" });
    await expect(remove).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: /^Tomorrow/ })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(remove).toHaveCount(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test("long lists can be ordered by due date", async ({ page, context }) => {
  const now = today();
  await seed(context.request, [{ text: "None" }, { text: "Far", due: addDays(now, 40) }, { text: "Soon", due: now }]);
  await page.goto("/p/a?tab=todos");
  const names = panel(page, "To-dos").getByRole("checkbox");
  const order = () => names.evaluateAll((all) => all.map((e) => e.getAttribute("aria-label")));
  await expect.poll(order).toEqual(["None", "Far", "Soon"]);
  await page.getByLabel("Order").selectOption("due");
  await expect.poll(order).toEqual(["Soon", "Far", "None"]);
  await page.reload();
  await expect.poll(order).toEqual(["Soon", "Far", "None"]);
});

// The same moment is 29 December in one place and 30 December in the other.
for (const [timezoneId, title, label] of [
  ["America/Los_Angeles", "Tuesday 29 December", "Due Today"],
  ["Pacific/Kiritimati", "Wednesday 30 December", "Due 1 day late"],
]) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test(`a due date is the same day everywhere: ${timezoneId}`, async ({ page, context }) => {
      await seed(context.request, [{ text: "Pay rent", due: "2026-12-29" }, { text: "Call home", due: "2026-12-30" }]);
      await page.clock.setFixedTime(new Date("2026-12-29T20:00:00Z"));
      await page.goto("/today");
      await expect(page.getByText(title)).toBeVisible();
      await expect(page.getByRole("listitem").filter({ hasText: "Pay rent" }).getByRole("button", { name: new RegExp(`^${label}, Tuesday 29 December`) })).toBeVisible();

      // Midnight passes while the page is open
      if (timezoneId === "America/Los_Angeles") {
        await page.clock.setFixedTime(new Date("2026-12-30T08:00:01Z"));
        await page.evaluate(() => window.dispatchEvent(new Event("focus")));
        await expect(page.getByText("Wednesday 30 December")).toBeVisible();
        await expect(list(page, "Late").getByRole("checkbox", { name: "Pay rent" })).toBeVisible();
        await expect(list(page, "Today").getByRole("checkbox", { name: "Call home" })).toBeVisible();
      }
    });
  });
}

test("the server refuses dates that don't exist, and ticking keeps the date", async ({ context }) => {
  await seed(context.request, [{ text: "A", due: "2026-12-29" }]);
  const change = (data: object) => context.request.patch("/api/items/todos/t0", { headers, data });
  for (const due of ["2026-02-30", "29-12-2026", "2026-12-29T10:00:00Z", "", "1026-01-01", 5]) expect((await change({ due })).status(), String(due)).toBe(400);
  expect(await (await change({ done: true })).json()).toMatchObject({ done: true, due: "2026-12-29" });
  expect(await (await change({ due: null })).json()).toMatchObject({ done: true, due: null });
  expect((await context.request.get("/api/agenda")).status()).toBe(400);
  expect((await context.request.get("/api/agenda?until=soon")).status()).toBe(400);
});
