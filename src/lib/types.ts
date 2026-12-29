import type { ProjectColor } from "./colors";
import type { Day } from "./dates";

export type NoteKind = "simple" | "markdown";
export type TodoTerm = "short" | "long";

type Saved = { id: string; createdAt: number; updatedAt: number };
type InProject = Saved & { projectId: string };

export type ProjectInput = {
  title: string;
  description: string;
  color: ProjectColor | null;
  pinned: boolean;
  archived: boolean;
};
export type NoteInput = { kind: NoteKind; title: string; body: string };
/** `due` is a calendar day such as "2026-12-29", or null. */
export type TodoInput = { text: string; term: TodoTerm; done: boolean; due: Day | null };
export type QuestionInput = { text: string; askTo: string };

export type Project = Saved & ProjectInput;
/**
 * A project in the list, with what is waiting inside it. `due` counts the to-dos for today and
 * the late ones. `activeAt` is when something in it last changed.
 */
export type ProjectSummary = Project & { notes: number; openTodos: number; due: number; questions: number; activeAt: number };
export type Note = InProject & NoteInput;
export type Todo = InProject & TodoInput;
export type Question = InProject & QuestionInput;
