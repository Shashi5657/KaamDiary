import { expect, type Page } from "@playwright/test";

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
