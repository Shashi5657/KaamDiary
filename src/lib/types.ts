export type NoteKind = "simple" | "markdown";
export type TodoTerm = "short" | "long";

type Saved = { id: string; createdAt: number; updatedAt: number };
type InProject = Saved & { projectId: string };

export type ProjectInput = { title: string; description: string };
export type NoteInput = { kind: NoteKind; title: string; body: string };
export type TodoInput = { text: string; term: TodoTerm; done: boolean };
export type QuestionInput = { text: string; askTo: string };

export type Project = Saved & ProjectInput;
export type Note = InProject & NoteInput;
export type Todo = InProject & TodoInput;
export type Question = InProject & QuestionInput;
