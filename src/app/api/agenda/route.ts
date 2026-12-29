import { day } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { listAgenda } from "@/server/diary";

/** Open to-dos from every active project: those due up to a day, and the short term ones without a date. */
export const GET = withUser((userId, request) => listAgenda(userId, day.parse(new URL(request.url).searchParams.get("until"))));
