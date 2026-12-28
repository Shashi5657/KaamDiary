import { randomUUID } from "node:crypto";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";

export const ORIGIN = "http://localhost:4701";
export const PASSWORD = "only-for-tests-123";

/** Makes a new account through the real API. The context is signed in afterwards. */
export async function signUp(context: BrowserContext) {
  const email = `${randomUUID()}@example.test`;
  const response = await context.request.post(`${ORIGIN}/api/auth/sign-up/email`, {
    data: { email, password: PASSWORD, name: "Test" },
    headers: { origin: ORIGIN },
  });
  expect(response.status()).toBe(200);
  return email;
}

export const randomIp = () => `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 254) + 1).join(".")}`;

/** Every test gets its own address, so one test's sign-in limit doesn't stop another. */
export const guestTest = base.extend({
  extraHTTPHeaders: async ({}, use) => use({ "x-forwarded-for": randomIp() }),
});

/** Every test starts signed in to its own new, empty account. */
export const test = guestTest.extend<{ email: string }>({
  email: [async ({ context }, use) => use(await signUp(context)), { auto: true }],
});

/** On narrow screens the sections are tabs, so open the right one first. */
export async function openSection(page: Page, name: "Notes" | "To-dos" | "Questions") {
  await page.getByRole("heading", { level: 1 }).waitFor(); // the page has loaded
  const tab = page.getByRole("button", { name, exact: true });
  if (await tab.isVisible()) await tab.click();
}

export async function addProject(page: Page, title: string, description = "") {
  await page.goto("/");
  await page.getByRole("button", { name: "New project" }).click();
  await page.keyboard.type(title); // the title box must already have the focus
  if (description) {
    await page.getByLabel(/Description/).click();
    await page.keyboard.type(description);
  }
  await page.getByRole("button", { name: "Add project" }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

export async function addTodo(page: Page, text: string, term: "Short term" | "Long term" = "Short term") {
  await openSection(page, "To-dos");
  const section = page.getByRole("region", { name: "To-dos" });
  await section.locator("label", { hasText: term }).first().click();
  await section.getByRole("textbox", { name: "New to-do" }).click();
  await page.keyboard.type(text);
  await section.getByRole("button", { name: "Add", exact: true }).click();
  await expect(section.getByRole("checkbox", { name: text })).toBeVisible();
}

export async function addNote(page: Page, kind: "Simple" | "Markdown", title: string, body: string) {
  await openSection(page, "Notes");
  await page.getByRole("button", { name: "Add note" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("label", { hasText: kind }).click();
  if (title) await dialog.getByLabel("Note title").fill(title);
  await dialog.getByRole("textbox", { name: "Note", exact: true }).fill(body);
  await dialog.getByRole("button", { name: "Save note" }).click();
  await expect(dialog).toBeHidden();
}
