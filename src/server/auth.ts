import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous } from "better-auth/plugins/anonymous";
import { headers } from "next/headers";
import { db } from "./db";
import * as schema from "./db/schema";
import { deleteOldDemos, demoIsOver } from "./demo";
import { env } from "./env";

/** Cookies on localhost are shared by all ports, so this app's have their own name. */
export const COOKIE_PREFIX = "kaamdiary";

export const auth = betterAuth({
  appName: "KaamDiary",
  baseURL: env.appOrigin,
  secret: env.authSecret,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  session: { expiresIn: 60 * 60 * 24 * 30 }, // 30 days, and it moves forward while you use the app
  // Better Auth allows 3 sign-in tries in 10 seconds. The counts live in the database,
  // so they also work when several copies of the server are running.
  // Each demo fills an account, so one address can start only a few in an hour.
  rateLimit: { storage: "database", customRules: { "/sign-in/anonymous": { window: 60 * 60, max: 10 } } },
  // Guests for the demo. Signing up or in from a demo deletes that demo.
  plugins: [anonymous({ generateName: () => "Demo" })],
  advanced: { cookiePrefix: COOKIE_PREFIX },
});

/** The signed-in user of this request, or null. A guest is a user too, until their demo is over. */
export async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, email, isAnonymous, createdAt } = session.user;
  if (isAnonymous && demoIsOver(createdAt)) {
    await deleteOldDemos();
    return null;
  }
  return { id, email, isDemo: !!isAnonymous };
}
