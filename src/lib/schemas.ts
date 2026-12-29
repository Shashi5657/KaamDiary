import { z } from "zod";
import { COLOR_NAMES } from "./colors";

/** PostgreSQL can't store the character \0, so drop it. */
const text = (max: number) =>
  z
    .string()
    .max(max, "This text is too long.")
    .transform((value) => value.replaceAll("\0", ""));
const filled = (max: number) => text(max).refine((value) => value.trim() !== "", "Please write something first.");

const project = { title: filled(500), description: text(20_000) };
const color = z.enum(COLOR_NAMES).nullable();
/** With defaults, so older backups that don't have these fields still work. */
const newProject = { ...project, color: color.default(null), pinned: z.boolean().default(false), archived: z.boolean().default(false) };
const note = { kind: z.enum(["simple", "markdown"]), title: text(500), body: text(500_000) };
const todo = { text: filled(20_000), term: z.enum(["short", "long"]), done: z.boolean() };
const question = { text: filled(20_000), askTo: text(500) };

export const projectInput = z.object(newProject);
/** No defaults here: a change to the title must not also unpin the project. */
export const projectChanges = z.object({ ...project, color, pinned: z.boolean(), archived: z.boolean() }).partial();
export const sectionInputs = {
  notes: z.object(note),
  todos: z.object(todo),
  questions: z.object(question),
};

const time = z.number().int().min(0).max(4_102_444_800_000); // up to the year 2100
const saved = { id: z.string().min(1).max(100), createdAt: time, updatedAt: time };
const inProject = { ...saved, projectId: z.string().min(1).max(100) };

export const sectionItems = {
  notes: z.object({ ...inProject, ...note }),
  todos: z.object({ ...inProject, ...todo }),
  questions: z.object({ ...inProject, ...question }),
};

export const backupSchema = z.object({
  app: z.literal("kaamdiary"),
  version: z.literal(1),
  exportedAt: z.string(),
  projects: z.array(z.object({ ...saved, ...newProject })),
  notes: z.array(sectionItems.notes),
  todos: z.array(sectionItems.todos),
  questions: z.array(sectionItems.questions),
});

export type Backup = z.infer<typeof backupSchema>;
export type SectionName = keyof typeof sectionInputs;
