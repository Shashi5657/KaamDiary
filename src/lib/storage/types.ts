import type {
  Note, NoteInput, Project, ProjectInput, ProjectSummary, Question, QuestionInput, Todo, TodoInput,
} from "@/lib/types";
import type { Day } from "@/lib/dates";
import type { Backup } from "@/lib/schemas";

/** Notes, to-dos and questions all behave the same, so they share one shape. */
export interface Collection<Item, Input> {
  list(projectId: string): Promise<Item[]>;
  create(projectId: string, input: Input): Promise<Item>;
  update(id: string, changes: Partial<Input>): Promise<Item>;
  remove(id: string): Promise<void>;
  /** Puts a removed item back exactly as it was. Used by "Undo". */
  restore(item: Item): Promise<void>;
}

/**
 * The only door between the screens and the data.
 *
 * Phase 1 kept everything in the browser database. Because every method was
 * already async, the API version could replace it without rewriting the
 * screens.
 */
export interface DiaryStore {
  projects: {
    list(): Promise<ProjectSummary[]>;
    create(input: Pick<ProjectInput, "title" | "description" | "color">): Promise<Project>;
    update(id: string, changes: Partial<ProjectInput>): Promise<Project>;
    /** Also removes the notes, to-dos and questions inside the project. */
    remove(id: string): Promise<void>;
  };
  notes: Collection<Note, NoteInput>;
  todos: Collection<Todo, TodoInput>;
  questions: Collection<Question, QuestionInput>;
  /** Open to-dos of all active projects: due up to that day, or short term without a date. */
  agenda(until: Day): Promise<Todo[]>;
  /** Fills the empty account of a guest who starts the demo. */
  startDemo(today: Day): Promise<void>;
  exportAll(): Promise<Backup>;
  /** Adds what is missing. If an item exists on both sides, the newer one stays. */
  importAll(backup: Backup): Promise<void>;
}
