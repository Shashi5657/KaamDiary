import "server-only";
import { and, count, eq, lt } from "drizzle-orm";
import { addDays, type Day } from "@/lib/dates";
import type { Backup } from "@/lib/schemas";
import { db } from "./db";
import { project, user } from "./db/schema";
import { importAll, NotFound } from "./diary";

/**
 * Everyone who tries the demo gets a guest account of their own, already filled in. So visitors
 * never see each other's text, and nobody's demo is reset while they use it.
 */

const ONE_DAY = 24 * 60 * 60 * 1000;

export const demoIsOver = (startedAt: Date) => Date.now() - startedAt.getTime() > ONE_DAY;

/** Deleting the guest also deletes everything that belongs to them. */
export async function deleteOldDemos() {
  await db.delete(user).where(and(eq(user.isAnonymous, true), lt(user.createdAt, new Date(Date.now() - ONE_DAY))));
}

/** Fills a new guest account. `today` comes from the browser, so the due dates fit the visitor's day. */
export async function startDemo(userId: string, today: Day) {
  const [guest] = await db.select({ id: user.id }).from(user).where(and(eq(user.id, userId), eq(user.isAnonymous, true)));
  const [{ projects }] = await db.select({ projects: count() }).from(project).where(eq(project.userId, userId));
  if (!guest || projects) throw new NotFound("Only a new demo can be filled in.");
  await importAll(userId, sampleDiary(today));
  await deleteOldDemos();
}

/* ---------- The sample diary. All of it is made up. ---------- */

/** Text, then the day it is due: 0 is today, -1 yesterday. */
type SampleTodo = [text: string, due?: number];
type Sample = {
  project: { title: string; description?: string; color: Backup["projects"][number]["color"]; pinned?: boolean };
  /** How many days ago it was last used. */
  age: number;
  short?: SampleTodo[];
  long?: SampleTodo[];
  done?: string[];
  questions?: [text: string, askTo: string][];
  notes?: { title: string; body: string; kind?: "simple" | "markdown" }[];
};

const SAMPLES: Sample[] = [
  {
    project: { title: "Bakery online orders", description: "Menu, cart and pickup times for a small bakery", color: "orange", pinned: true },
    age: 0,
    short: [
      ["Confirm pickup time slots with the client", -1],
      ["Build the cart page", 0],
      ["Fix the menu image size on phones", 0],
      ["Send the first demo link", 1],
      ["Add the sold out label", 3],
      ["Test the order email"],
      ["Update the footer links"],
    ],
    long: [["Make menu images load faster"], ["Clean up the old button styles"], ["Add an order history page"], ["Write tests for the price rules"]],
    done: ["Show prices with tax", "Set up the project and database"],
    questions: [
      ["Can customers cancel an order after paying?", "Client"],
      ["Which pickup times are open on Sunday?", "Client"],
      ["Do we need cash on pickup in the first version?", "Client"],
      ["Is the mobile menu a drawer or a full page?", "Designer"],
      ["What should an empty cart look like?", "Designer"],
      ["Do we store card details, or only the payment id?", "Senior developer"],
      ["Who writes the refund policy text?", ""],
    ],
    notes: [
      {
        title: "Kickoff meeting",
        kind: "markdown",
        body: "# What we agreed\n\n- **Pickup only**, no delivery in the first version\n- Orders close at 6 pm for the next day\n- The owner updates the menu, so it needs a simple admin page\n\n## Next\n\n1. Send two home page ideas\n2. Agree on the pickup slots",
      },
      { title: "Brand details", body: "Warm orange and cream. The logo file comes on Monday. Keep the photos large and the text short." },
      {
        title: "Order states",
        kind: "markdown",
        body: "| State | Who changes it |\n|---|---|\n| New | Customer |\n| Baking | Bakery |\n| Ready | Bakery |\n| Picked up | Bakery |",
      },
      { title: "Launch checklist", body: "Domain, order emails, privacy page, test order with a real phone, and a short guide for the owner." },
    ],
  },
  {
    project: { title: "Clinic booking app", description: "Appointments and reminders", color: "teal", pinned: true },
    age: 0.2,
    short: [["Call about the reminder texts", 0], ["Block past dates in the calendar", 2], ["Review the sign-up form"], ["Add the doctor filter"]],
    long: [["Support a second branch"], ["Move reminders to a queue"]],
    questions: [["How long is one appointment?", "Client"], ["Who can see patient notes?", "Client"], ["Do we need Hindi and Kannada?", "Client"]],
    notes: [{ title: "Booking rules", body: "No bookings less than two hours before. One free change per booking." }],
  },
  {
    project: { title: "School website", description: "New pages for admissions", color: "blue" },
    age: 1.1,
    short: [["Upload the new timetable", 0], ["Check the contact form", 4]],
    long: [["Replace the slider on the home page"]],
    questions: [["Who approves the admission dates?", "Client"]],
    notes: [{ title: "Page list", body: "Home, About, Admissions, Teachers, News, Contact." }],
  },
  {
    project: { title: "Travel agency site", color: "violet" },
    age: 2.2,
    short: [["Compress the tour photos"], ["Fix the date picker on iPhone", 5]],
    long: [["Add a wish list"]],
    questions: [["Do prices include flights?", "Client"]],
  },
  {
    project: { title: "Invoice generator", description: "A small tool for my own invoices", color: "gold" },
    age: 4,
    short: [["Add the GST number field"]],
    long: [["Export as PDF"]],
    notes: [{ title: "Number format", body: "INV-2026-001, and start again every year." }],
  },
  {
    project: { title: "Learn Docker", color: "slate" },
    age: 6,
    short: [["Finish the networking chapter", 6]],
    long: [["Put one project in a container"]],
    questions: [["When do I need Compose?", "Senior developer"]],
  },
];

function sampleDiary(today: Day): Backup {
  const diary: Backup = { app: "kaamdiary", version: 1, exportedAt: "", projects: [], notes: [], todos: [], questions: [] };
  const now = Date.now();
  let made = 0;

  for (const [i, { project, age, short = [], long = [], done = [], questions = [], notes = [] }] of SAMPLES.entries()) {
    const projectId = `demo-project-${i}`;
    // Each one is a minute older than the one before, so the lists keep this order.
    const saved = () => {
      const at = now - age * ONE_DAY - made * 60_000;
      return { id: `demo-${made++}`, createdAt: at, updatedAt: at };
    };
    const todo = (term: "short" | "long", isDone = false) => ([text, due]: SampleTodo) =>
      diary.todos.push({ ...saved(), projectId, text, term, done: isDone, due: due === undefined ? null : addDays(today, due) });

    diary.projects.push({ description: "", pinned: false, archived: false, ...project, ...saved(), id: projectId });
    short.forEach(todo("short"));
    long.forEach(todo("long"));
    done.forEach((text) => todo("short", true)([text]));
    for (const [text, askTo] of questions) diary.questions.push({ ...saved(), projectId, text, askTo });
    for (const { title, body, kind = "simple" } of notes) diary.notes.push({ ...saved(), projectId, title, body, kind });
  }
  return diary;
}
