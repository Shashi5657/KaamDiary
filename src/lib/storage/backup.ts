import { backupSchema, type Backup } from "@/lib/schemas";

/** A backup file comes from outside the app, so check it before saving any of it. */
export function parseBackup(text: string): Backup {
  try {
    return backupSchema.parse(JSON.parse(text));
  } catch {
    throw new Error("This file is not a KaamDiary backup. Nothing was changed.");
  }
}
