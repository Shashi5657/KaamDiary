import type { ProjectColor } from "./colors";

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
export type TodoInput = { text: string; term: TodoTerm; done: boolean };
export type QuestionInput = { text: string; askTo: string };

export type Project = Saved & ProjectInput;
/** A project in the list, with what is waiting inside it. `activeAt` is when something in it last changed. */
export type ProjectSummary = Project & { notes: number; openTodos: number; questions: number; activeAt: number };
export type Note = InProject & NoteInput;
export type Todo = InProject & TodoInput;
export type Question = InProject & QuestionInput;
