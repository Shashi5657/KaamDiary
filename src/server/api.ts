import "server-only";
import { ZodError } from "zod";
import { sectionInputs, type SectionName } from "@/lib/schemas";
import { getUser } from "./auth";
import { NotFound } from "./diary";
import { env } from "./env";

const reply = (status: number, body: unknown) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const problem = (status: number, message: string) => reply(status, { message });

/**
 * Wraps every diary route. A route can't forget to check who is asking,
 * because this is the only way it gets a user id.
 */
export function withUser<Params = unknown>(
  handler: (userId: string, request: Request, params: Params) => Promise<unknown>,
) {
  return async (request: Request, context: { params: Promise<Params> }) => {
    try {
      // Another website must not be able to change data by using the visitor's cookie.
      if (request.method !== "GET" && request.headers.get("origin") !== env.appOrigin) {
        return problem(403, "This request came from another address.");
      }
      const user = await getUser();
      if (!user) return problem(401, "You are signed out.");
      return reply(200, (await handler(user.id, request, await context.params)) ?? null);
    } catch (error) {
      if (error instanceof NotFound) return problem(404, error.message);
      if (error instanceof ZodError) return problem(400, error.issues[0]?.message ?? "Something in this isn't right.");
      if (error instanceof SyntaxError) return problem(400, "This isn't valid JSON.");
      console.error(error);
      return problem(500, "The server had a problem. Please try again.");
    }
  };
}

export function sectionName(name: string): SectionName {
  if (Object.hasOwn(sectionInputs, name)) return name as SectionName;
  throw new NotFound("There is no such section.");
}
