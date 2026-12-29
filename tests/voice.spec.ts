import { expect, type Page } from "@playwright/test";
import { addProject, openAccount, openSection, panel, test } from "./helpers";

// A pretend speech engine, so these tests check our code and not a cloud service.
async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    class Fake {
      static now: Fake;
      lang = "";
      continuous = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        Fake.now = this;
      }
      stop() {
        setTimeout(() => this.onend?.());
      }
      abort() {}
    }
    const w = window as unknown as Record<string, unknown>;
    w.webkitSpeechRecognition = w.SpeechRecognition = Fake;
    w.say = (text: string, isFinal: boolean) =>
      Fake.now.onresult?.({ resultIndex: 0, results: [{ isFinal, 0: { transcript: text } }] });
    w.fail = (error: string) => {
      Fake.now.onerror?.({ error });
      Fake.now.onend?.();
    };
    w.voiceLang = () => Fake.now.lang;
  });
}
const say = (page: Page, text: string, isFinal = true) =>
  page.evaluate(([t, f]) => (window as unknown as { say: (t: string, f: boolean) => void }).say(t, f), [text, isFinal] as const);

test("speak a to-do, a question and a note", async ({ page }) => {
  await fakeSpeech(page);
  await addProject(page, "Work");

  await openSection(page, "To-dos");
  const todo = page.getByRole("textbox", { name: "New to-do" });
  await todo.click();
  await page.keyboard.type("Today:");
  await page.getByRole("button", { name: "Voice typing: New to-do" }).click();
  await say(page, "fix the", false);
  await expect(page.getByText("fix the", { exact: true })).toBeVisible();
  await say(page, "fix the login");
  await expect(todo).toHaveValue("Today: fix the login");
  await say(page, "before lunch", false);
  // Adding while still talking must keep the last words
  await panel(page, "To-dos").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Today: fix the login before lunch" })).toBeVisible();
  await expect(todo).toHaveValue("");
  await expect(page.getByRole("button", { name: "Voice typing: New to-do" })).toBeVisible();

  await openSection(page, "Questions");
  await page.getByRole("button", { name: "Voice typing: New question" }).click();
  await say(page, "who approves this");
  await page.getByRole("button", { name: "Stop voice typing: New question" }).click();
  await panel(page, "Questions").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "who approves this" })).toBeVisible();

  await openSection(page, "Notes");
  await page.getByRole("button", { name: "Add note" }).click();
  const note = page.getByRole("textbox", { name: "Note", exact: true });
  await page.keyboard.type("Start end");
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
  await page.getByRole("button", { name: "Voice typing: Note" }).click();
  await say(page, "middle");
  await say(page, "part");
  await expect(note).toHaveValue("Start middle part end");
  await page.getByRole("button", { name: "Save note" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Open note: Start middle part end" })).toBeVisible();
});

test("a hint appears when nothing is heard", async ({ page }) => {
  await fakeSpeech(page);
  await page.clock.install();
  await addProject(page, "Work");
  await openSection(page, "Questions");
  await page.getByRole("button", { name: "Voice typing: New question" }).click();
  await expect(page.getByText("Listening… speak now")).toBeVisible();
  await page.clock.fastForward(10_500);
  await expect(page.getByText("no words yet")).toBeVisible();
  await say(page, "hello there", false);
  await expect(page.getByText("hello there")).toBeVisible();
  await expect(page.getByText("no words yet")).toHaveCount(0);
});

test("voice language is used and remembered", async ({ page }) => {
  await fakeSpeech(page);
  await page.goto("/");
  await openAccount(page);
  await page.getByLabel("Voice").selectOption("hi-IN");
  await addProject(page, "Work");
  await openSection(page, "Questions");
  await page.getByRole("button", { name: "Voice typing: New question" }).click();
  expect(await page.evaluate(() => (window as unknown as { voiceLang: () => string }).voiceLang())).toBe("hi-IN");
});

test("clear messages when the mic is blocked or voice is missing", async ({ page, context }) => {
  await fakeSpeech(page);
  await addProject(page, "Work");
  await openSection(page, "Questions");
  await page.getByRole("button", { name: "Voice typing: New question" }).click();
  await page.evaluate(() => (window as unknown as { fail: (e: string) => void }).fail("not-allowed"));
  await expect(page.getByText("The microphone is blocked")).toBeVisible();

  const plain = await context.newPage();
  await plain.addInitScript(() => {
    for (const name of ["SpeechRecognition", "webkitSpeechRecognition"])
      Object.defineProperty(window, name, { value: undefined });
  });
  await plain.goto(page.url());
  await openSection(plain, "Questions");
  await plain.getByRole("button", { name: "Voice typing: New question" }).click();
  await expect(plain.getByText("This browser has no voice typing")).toBeVisible();
});
