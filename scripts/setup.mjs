// Makes .env from .env.example with a random secret. Never touches an .env that already exists.
import { randomBytes } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const secret = randomBytes(32).toString("base64url");
const text = readFileSync(".env.example", "utf8").replace(/^BETTER_AUTH_SECRET=.*$/m, `BETTER_AUTH_SECRET=${secret}`);

try {
  writeFileSync(".env", text, { flag: "wx" });
  console.log("Created .env. Now open it and put your PostgreSQL password in DATABASE_URL.");
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.log(".env already exists, so nothing was changed.");
}
