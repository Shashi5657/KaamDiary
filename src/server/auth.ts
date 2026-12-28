import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { headers } from "next/headers";
import { db } from "./db";
import * as schema from "./db/schema";
import { env } from "./env";

export const auth = betterAuth({
  appName: "KaamDiary",
  baseURL: env.appOrigin,
  secret: env.authSecret,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  session: { expiresIn: 60 * 60 * 24 * 30 }, // 30 days, and it moves forward while you use the app
  // Better Auth allows 3 sign-in tries in 10 seconds. The counts live in the database,
  // so they also work when several copies of the server are running.
  rateLimit: { storage: "database" },
  advanced: { cookiePrefix: "kaamdiary" }, // cookies on localhost are shared by all ports
});

/** The signed-in user of this request, or null. */
export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}
