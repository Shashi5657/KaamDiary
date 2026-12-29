import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, getTableColumns, isNull, lte, max, or, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { z } from "zod";
import type { Backup, projectChanges, projectInput, SectionName, sectionInputs, sectionItems } from "@/lib/schemas";
import { db } from "./db";
import { note, project, question, todo } from "./db/schema";

/**
 * Everything the app may do with diary data. Every function takes the user's id first and uses it
 * in every query, so asking for somebody else's item gives "not found", as if it didn't exist.
 */

export class NotFound extends Error {}

type Input = z.infer<(typeof sectionInputs)[SectionName]>;
type Item = z.infer<(typeof sectionItems)[SectionName]>;

// The three sections share the same columns apart from their own text, so one set of functions
// serves all of them. TypeScript can't follow that, so they are treated as "note" here. What goes
// in was already checked by the zod schema of the right section.
const tables = { notes: note, todos: todo, questions: question } as unknown as Record<SectionName, typeof note>;
type NoteRow = typeof note.$inferInsert;

/** The browser has no use for the owner's id. */
function hideOwner<Row extends { userId: string }>({ userId: _, ...rest }: Row) {
  return rest;
}

function found<Row extends { userId: string }>(rows: Row[], message: string) {
  if (!rows[0]) throw new NotFound(message);
  return hideOwner(rows[0]);
}

const GONE = "This was already deleted, maybe in another tab.";
const NO_PROJECT = "This project was deleted, so nothing can be added to it.";

function stamp() {
  const now = Date.now();
  return { id: randomUUID(), createdAt: now, updatedAt: now };
}

/** Code 23503 is PostgreSQL saying "the project this points to doesn't exist". */
async function needsProject<T>(work: Promise<T>) {
  try {
    return await work;
  } catch (error) {
    const cause = error instanceof Error ? (error.cause as { code?: string } | undefined) : undefined;
    if (cause?.code === "23503") throw new NotFound(NO_PROJECT);
    throw error;
  }
}

/* ---------- Projects ---------- */

/**
 * All projects with what is waiting inside each, the most recently used first. One query, however
 * many there are. The browser says what day it is: the server may be in another time zone.
 */
export async function listProjects(userId: string, today: string | null) {
  const tally = (table: typeof note | typeof todo | typeof question, name: string) =>
    db
      .select({
        projectId: table.projectId,
        amount: (table === todo ? sql<number>`count(*) filter (where not ${todo.done})` : count()).mapWith(Number).as(`${name}_amount`),
        due: (table === todo ? sql<number>`count(*) filter (where not ${todo.done} and ${todo.due} <= ${today}::date)` : sql<number>`0`)
          .mapWith(Number)
          .as(`${name}_due`),
        last: max(table.updatedAt).as(`${name}_last`),
      })
      .from(table)
      .where(eq(table.userId, userId))
      .groupBy(table.projectId)
      .as(name);
  const notes = tally(note, "notes");
  const todos = tally(todo, "todos");
  const questions = tally(question, "questions");
  const amount = (of: typeof notes) => sql<number>`coalesce(${of.amount}, 0)`.mapWith(Number);
  const activeAt = sql<number>`greatest(${project.createdAt}, ${notes.last}, ${todos.last}, ${questions.last})`.mapWith(project.updatedAt);

  const rows = await db
    .select({ ...getTableColumns(project), notes: amount(notes), openTodos: amount(todos), questions: amount(questions), due: sql<number>`coalesce(${todos.due}, 0)`.mapWith(Number), activeAt })
    .from(project)
    .leftJoin(notes, eq(notes.projectId, project.id))
    .leftJoin(todos, eq(todos.projectId, project.id))
    .leftJoin(questions, eq(questions.projectId, project.id))
    .where(eq(project.userId, userId))
    .orderBy(desc(activeAt), project.id);
  return rows.map(hideOwner);
}

export async function createProject(userId: string, input: z.infer<typeof projectInput>) {
  return found(await db.insert(project).values({ ...input, ...stamp(), userId }).returning(), GONE);
}

export async function updateProject(userId: string, id: string, changes: z.infer<typeof projectChanges>) {
  const rows = await db
    .update(project)
    .set({ ...changes, updatedAt: Date.now() })
    .where(and(eq(project.userId, userId), eq(project.id, id)))
    .returning();
  return found(rows, GONE);
}

/** The database removes the notes, to-dos and questions of the project with it (on delete cascade). */
export async function removeProject(userId: string, id: string) {
  await db.delete(project).where(and(eq(project.userId, userId), eq(project.id, id)));
}

/* ---------- Today ---------- */

export async function listAgenda(userId: string, until: string) {
  const rows = await db
    .select(getTableColumns(todo))
    .from(todo)
    .innerJoin(project, and(eq(project.userId, todo.userId), eq(project.id, todo.projectId)))
    .where(
      and(
        eq(todo.userId, userId),
        eq(todo.done, false),
        eq(project.archived, false),
        or(lte(todo.due, until), and(isNull(todo.due), eq(todo.term, "short"))),
      ),
    )
    .orderBy(asc(todo.due), desc(todo.createdAt), todo.id); // to-dos without a date come last
  return rows.map(hideOwner);
}

/* ---------- Notes, to-dos and questions ---------- */

export async function listItems(userId: string, section: SectionName, projectId: string) {
  const table = tables[section];
  const rows = await db
    .select()
    .from(table)
    .where(and(eq(table.userId, userId), eq(table.projectId, projectId)))
    .orderBy(desc(table.createdAt), table.id);
  return rows.map(hideOwner);
}

export async function createItem(userId: string, section: SectionName, projectId: string, input: Input) {
  const row = { ...input, ...stamp(), projectId, userId } as NoteRow;
  return found(await needsProject(db.insert(tables[section]).values(row).returning()), GONE);
}

export async function updateItem(userId: string, section: SectionName, id: string, changes: Partial<Input>) {
  const table = tables[section];
  const rows = await db
    .update(table)
    .set({ ...(changes as Partial<NoteRow>), updatedAt: Date.now() })
    .where(and(eq(table.userId, userId), eq(table.id, id)))
    .returning();
  return found(rows, GONE);
}

export async function removeItem(userId: string, section: SectionName, id: string) {
  const table = tables[section];
  await db.delete(table).where(and(eq(table.userId, userId), eq(table.id, id)));
}

/** Puts back an item that was just deleted. If it is somehow still there, it stays as it is. */
export async function restoreItem(userId: string, section: SectionName, item: Item) {
  await needsProject(db.insert(tables[section]).values({ ...item, userId } as NoteRow).onConflictDoNothing());
}

/* ---------- Backup ---------- */

export async function exportAll(userId: string): Promise<Backup> {
  // One "repeatable read" transaction, so all four lists come from the same moment.
  return db.transaction(
    async (tx) => {
      const projects = await tx.select().from(project).where(eq(project.userId, userId));
      const notes = await tx.select().from(note).where(eq(note.userId, userId));
      const todos = await tx.select().from(todo).where(eq(todo.userId, userId));
      const questions = await tx.select().from(question).where(eq(question.userId, userId));
      return {
        app: "kaamdiary",
        version: 1,
        exportedAt: new Date().toISOString(),
        projects: projects.map(hideOwner),
        notes: notes.map(hideOwner),
        todos: todos.map(hideOwner),
        questions: questions.map(hideOwner),
      };
    },
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
}

/** Adds what is missing. If an item is on both sides, the newer one stays. All of it is saved, or nothing. */
export async function importAll(userId: string, backup: Backup) {
  const known = new Set(backup.projects.map((p) => p.id));
  const inside = <T extends { projectId: string }>(items: T[]) => items.filter((item) => known.has(item.projectId));

  await db.transaction(async (tx) => {
    async function save(table: typeof project | typeof note, items: { id: string; updatedAt: number }[]) {
      // The same id twice would make the insert fail, so keep the last one.
      const rows = [...new Map(items.map((item) => [item.id, { ...item, userId }])).values()];
      if (!rows.length) return;
      const columns = Object.keys(rows[0]).filter((name) => name !== "id" && name !== "userId");
      const set = Object.fromEntries(
        columns.map((name) => [name, sql`excluded.${sql.identifier(table[name as "updatedAt"].name)}`]),
      );
      for (let i = 0; i < rows.length; i += 500) {
        await tx
          .insert(table as PgTable)
          .values(rows.slice(i, i + 500))
          .onConflictDoUpdate({
            target: [table.userId, table.id],
            set,
            setWhere: sql`${table.updatedAt} < excluded.updated_at`,
          });
      }
    }
    await save(project, backup.projects);
    await save(tables.notes, inside(backup.notes));
    await save(tables.todos, inside(backup.todos));
    await save(tables.questions, inside(backup.questions));
  });
}
