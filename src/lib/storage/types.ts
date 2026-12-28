import type {
  Note, NoteInput, Project, ProjectInput, Question, QuestionInput, Todo, TodoInput,
} from "@/lib/types";
import type { Backup } from "./backup";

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
 * Every method is async, even though the browser database is local, so a
 * version that calls an API with fetch() can replace it without touching
 * any component.
 */
export interface DiaryStore {
  projects: {
    list(): Promise<Project[]>;
    create(input: ProjectInput): Promise<Project>;
    update(id: string, changes: Partial<ProjectInput>): Promise<Project>;
    /** Also removes the notes, to-dos and questions inside the project. */
    remove(id: string): Promise<void>;
  };
  notes: Collection<Note, NoteInput>;
  todos: Collection<Todo, TodoInput>;
  questions: Collection<Question, QuestionInput>;
  exportAll(): Promise<Backup>;
  /** Adds what is missing. If an item exists on both sides, the newer one stays. */
  importAll(backup: Backup): Promise<void>;
}
