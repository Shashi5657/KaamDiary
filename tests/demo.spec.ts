import { expect, type Page } from "@playwright/test";
import { Client } from "pg";
import { addProject, guestTest, openAccount, ORIGIN, PASSWORD, randomIp, test } from "./helpers";

const headers = { origin: ORIGIN };
const everything = async (page: Page) => (await page.request.get("/api/backup")).json();

async function startDemo(page: Page) {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL(/\/today$/);
  await expect(page.getByRole("checkbox", { name: "Build the cart page" })).toBeVisible();
}

guestTest("the demo opens with one click, is filled in, and can be left", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  await startDemo(page);
  await expect(page.getByText("This is a demo.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Late" }).getByRole("checkbox")).toHaveCount(1);
  await expect(page.getByRole("region", { name: "Today" }).getByRole("checkbox")).toHaveCount(4);
  await page.goto("/");
  await expect(page.getByRole("main").getByRole("list", { name: "Projects" }).getByRole("listitem")).toHaveCount(6);
  await expect(page.getByRole("main").getByRole("listitem").first()).toContainText("Bakery online orders");
  await addProject(page, "My own"); // everything works, not only looking
  await openAccount(page);
  await expect(page.getByRole("button", { name: "Account and settings" })).toContainText("Demo");
  await page.getByRole("button", { name: "Leave the demo" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await expect(page.getByRole("button", { name: "Try the demo" })).toBeVisible();
  expect(problems).toEqual([]);
});

guestTest("each visitor has their own demo", async ({ page, browser }) => {
  await startDemo(page);
  const other = await browser.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  const theirs = await other.newPage();
  await startDemo(theirs);
  const before = await everything(page);
  await theirs.request.delete("/api/projects/demo-project-0", { headers });
  await theirs.request.patch("/api/projects/demo-project-1", { headers, data: { title: "Something rude" } });
  expect((await everything(theirs)).projects).toHaveLength(5);
  expect({ ...(await everything(page)), exportedAt: "" }).toEqual({ ...before, exportedAt: "" });
  await other.close();
});

guestTest("signing up from the demo gives a new, empty account and deletes the demo", async ({ page, context, browser }) => {
  await startDemo(page);
  const demo = await browser.newContext({ baseURL: ORIGIN, storageState: await context.storageState() });
  expect((await demo.request.get("/api/projects")).status()).toBe(200);
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("heading", { name: "Create your account" })).toBeVisible();
  await page.getByLabel("Email").fill(`${randomIp()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(`${ORIGIN}/`);
  await expect(page.getByText("This is a demo.")).toHaveCount(0);
  expect((await everything(page)).projects).toEqual([]);
  expect((await demo.request.get("/api/projects")).status()).toBe(401);
  await demo.close();
});

test("a real account is never filled with samples", async ({ page }) => {
  await page.goto("/");
  const fill = () => page.request.post("/api/demo", { headers, data: { today: "2026-12-29" } });
  expect((await fill()).status()).toBe(404);
  expect((await everything(page)).projects).toEqual([]);
  // Nobody can call themselves a guest, or stop being one
  expect((await page.request.post("/api/auth/update-user", { headers, data: { isAnonymous: true } })).ok()).toBe(false);
  expect((await fill()).status()).toBe(404);
});

guestTest("one address can start only a few demos", async ({ page, playwright }) => {
  const ip = { "x-forwarded-for": randomIp() };
  for (let i = 0; i < 11; i++) {
    const fresh = await playwright.request.newContext({ baseURL: ORIGIN, extraHTTPHeaders: ip });
    expect((await fresh.post("/api/auth/sign-in/anonymous", { headers, data: {} })).status()).toBe(i < 10 ? 200 : 429);
    await fresh.dispose();
  }
  await page.setExtraHTTPHeaders(ip);
  await page.goto("/sign-in");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByText("Too many demos were started from your network.")).toBeVisible();
});

guestTest("a demo ends after a day, and only that one is deleted", async ({ page, browser }) => {
  await startDemo(page);
  const other = await browser.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { "x-forwarded-for": randomIp() } });
  const theirs = await other.newPage();
  await startDemo(theirs);

  const { user } = await (await page.request.get("/api/auth/get-session")).json();
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    await db.query(`update "user" set created_at = now() - interval '25 hours' where id = $1`, [user.id]);
    expect((await page.request.get("/api/projects")).status()).toBe(401);
    const left = await db.query(`select 1 from "user" where id = $1 union all select 1 from project where user_id = $1`, [user.id]);
    expect(left.rowCount).toBe(0);
  } finally {
    await db.end();
  }
  expect((await everything(theirs)).projects).toHaveLength(6);
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in$/);
  await startDemo(page); // and a new one can be started
  await other.close();
});
