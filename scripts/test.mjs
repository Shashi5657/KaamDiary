// Builds into .next-test, prepares the test database, then runs the browser tests.
// Anything after "npm test --" goes to Playwright.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const url = process.env.TEST_DATABASE_URL;
if (!url || url === process.env.DATABASE_URL) {
  console.error("Set TEST_DATABASE_URL in .env to a separate, empty database. The tests fill it with made-up users.");
  process.exit(1);
}

const env = {
  ...process.env,
  DATABASE_URL: url,
  BETTER_AUTH_SECRET: randomBytes(32).toString("base64url"),
  BETTER_AUTH_URL: "http://localhost:4701",
  NEXT_DIST_DIR: ".next-test",
};

const run = (command) =>
  new Promise((resolve, reject) => {
    spawn(command, { env, shell: true, stdio: "inherit" }).on("exit", (code) =>
      code ? reject(new Error(`"${command}" failed`)) : resolve(),
    );
  });

try {
  await Promise.all([run("npx next build"), run("npx drizzle-kit migrate")]);
  await run(["npx playwright test", ...process.argv.slice(2).map((arg) => JSON.stringify(arg))].join(" "));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
