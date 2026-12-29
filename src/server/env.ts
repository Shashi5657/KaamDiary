import "server-only";

/** On Vercel the address is known already. Elsewhere it comes from BETTER_AUTH_URL. */
const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;

function required(name: "DATABASE_URL" | "BETTER_AUTH_SECRET" | "BETTER_AUTH_URL") {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Run "npm run setup", then fill in the .env file.`);
  return value;
}

export const env = {
  databaseUrl: required("DATABASE_URL"),
  authSecret: required("BETTER_AUTH_SECRET"),
  appOrigin: new URL(process.env.BETTER_AUTH_URL || (vercelUrl ? `https://${vercelUrl}` : required("BETTER_AUTH_URL"))).origin,
};
