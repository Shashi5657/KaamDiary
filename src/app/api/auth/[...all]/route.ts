import { getSessionCookie } from "better-auth/cookies";
import { toNextJsHandler } from "better-auth/next-js";
import { auth, COOKIE_PREFIX } from "@/server/auth";

const handler = toNextJsHandler(auth);
export const { GET } = handler;

/**
 * A browser can still have the cookie of a session that is over. The guest plugin then tells the
 * browser to delete that cookie in the same answer that signs the person in, and they end up
 * signed out. So such a cookie is left out before the request goes on.
 */
export async function POST(request: Request) {
  const hasCookie = getSessionCookie(request, { cookiePrefix: COOKIE_PREFIX });
  if (!hasCookie || (await auth.api.getSession({ headers: request.headers }))) return handler.POST(request);
  const headers = new Headers(request.headers);
  headers.delete("cookie");
  return handler.POST(new Request(request, { headers }));
}
