import { day, projectInput } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { createProject, listProjects } from "@/server/diary";

export const GET = withUser((userId, request) =>
  listProjects(userId, day.nullable().parse(new URL(request.url).searchParams.get("today"))),
);

export const POST = withUser(async (userId, request) => createProject(userId, projectInput.parse(await request.json())));
