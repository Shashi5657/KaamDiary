import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/env";
import * as schema from "./schema";

// In development every code change reloads this file. Keep one pool instead of opening a new one each time.
const holder = globalThis as unknown as { diaryPool?: Pool };

function createPool() {
  const pool = new Pool({ connectionString: env.databaseUrl, max: 5, connectionTimeoutMillis: 10_000 });
  // Without this, a dropped idle connection (such as a database restart) would crash the whole app.
  pool.on("error", (error) => console.error("Database connection lost:", error.message));
  return pool;
}

const pool = (holder.diaryPool ??= createPool());

export const db = drizzle(pool, { schema });
