import { z } from "zod";

const saved = {
  id: z.string().min(1),
  createdAt: z.number(),
  updatedAt: z.number(),
};
const inProject = { ...saved, projectId: z.string().min(1) };

const backupSchema = z.object({
  app: z.literal("kaamdiary"),
  version: z.literal(1),
  exportedAt: z.string(),
  projects: z.array(z.object({ ...saved, title: z.string(), description: z.string() })),
  notes: z.array(
    z.object({ ...inProject, kind: z.enum(["simple", "markdown"]), title: z.string(), body: z.string() }),
  ),
  todos: z.array(
    z.object({ ...inProject, text: z.string(), term: z.enum(["short", "long"]), done: z.boolean() }),
  ),
  questions: z.array(z.object({ ...inProject, text: z.string(), askTo: z.string() })),
});

export type Backup = z.infer<typeof backupSchema>;

/** A backup file comes from outside the app, so check it before saving any of it. */
export function parseBackup(text: string): Backup {
  try {
    return backupSchema.parse(JSON.parse(text));
  } catch {
    throw new Error("This file is not a KaamDiary backup. Nothing was changed.");
  }
}
