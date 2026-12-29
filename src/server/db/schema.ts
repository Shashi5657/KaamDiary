import {
  bigint, boolean, customType, date, foreignKey, index, integer, pgEnum, pgTable, primaryKey, text, timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { ProjectColor } from "../../lib/colors";

/* ---------- Sign-in tables. Better Auth decides these columns. ---------- */

const time = (name: string) => timestamp(name, { withTimezone: true });

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  isAnonymous: boolean("is_anonymous").default(false), // a guest who is trying the demo
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
});

const ownerId = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    userId: ownerId(),
    token: text("token").notNull().unique(),
    expiresAt: time("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("session_user_idx").on(t.userId)],
);

/** One row per way to sign in. For email sign-in, `password` holds the hash, never the password. */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    userId: ownerId(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: time("created_at").notNull().defaultNow(),
    updatedAt: time("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- The diary ---------- */

/** A real timestamp in the database, and a number of milliseconds in the code, as the screens expect. */
const millis = customType<{ data: number; driverData: string }>({
  dataType: () => "timestamp (3) with time zone",
  toDriver: (value) => new Date(value).toISOString(),
  fromDriver: (value) => new Date(value).getTime(),
});

/**
 * The key is (user_id, id), not just id. An id only means something together with its owner, so
 * no query can find a row by id alone, and one person's ids can never clash with another's.
 */
const saved = () => ({
  userId: ownerId(),
  id: text("id").notNull(),
  createdAt: millis("created_at").notNull(),
  updatedAt: millis("updated_at").notNull(),
});

export const project = pgTable(
  "project",
  {
    ...saved(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    color: text("color").$type<ProjectColor>(), // empty for projects made before colors existed
    pinned: boolean("pinned").notNull().default(false),
    archived: boolean("archived").notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] })],
);

const inProject = () => ({ ...saved(), projectId: text("project_id").notNull() });

export const noteKind = pgEnum("note_kind", ["simple", "markdown"]);
export const todoTerm = pgEnum("todo_term", ["short", "long"]);

// The foreign key includes user_id too, so the database itself refuses an item
// that points to somebody else's project, even if the code has a bug.

export const note = pgTable(
  "note",
  { ...inProject(), kind: noteKind("kind").notNull(), title: text("title").notNull(), body: text("body").notNull() },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    foreignKey({ name: "note_project_fk", columns: [t.userId, t.projectId], foreignColumns: [project.userId, project.id] }).onDelete("cascade"),
    index("note_project_idx").on(t.userId, t.projectId),
  ],
);

export const todo = pgTable(
  "todo",
  {
    ...inProject(),
    text: text("text").notNull(),
    term: todoTerm("term").notNull(),
    done: boolean("done").notNull(),
    due: date("due", { mode: "string" }), // a calendar day without a time, so no time zone can move it
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    foreignKey({ name: "todo_project_fk", columns: [t.userId, t.projectId], foreignColumns: [project.userId, project.id] }).onDelete("cascade"),
    index("todo_project_idx").on(t.userId, t.projectId),
    // For the Today page. It holds only open to-dos with a date, so it stays small.
    index("todo_due_idx").on(t.userId, t.due).where(sql`not done and due is not null`),
  ],
);

export const question = pgTable(
  "question",
  { ...inProject(), text: text("text").notNull(), askTo: text("ask_to").notNull() },
  (t) => [
    primaryKey({ columns: [t.userId, t.id] }),
    foreignKey({ name: "question_project_fk", columns: [t.userId, t.projectId], foreignColumns: [project.userId, project.id] }).onDelete("cascade"),
    index("question_project_idx").on(t.userId, t.projectId),
  ],
);
