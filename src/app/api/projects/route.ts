import { projectInput } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { createProject, listProjects } from "@/server/diary";

export const GET = withUser((userId) => listProjects(userId));

export const POST = withUser(async (userId, request) => createProject(userId, projectInput.parse(await request.json())));
