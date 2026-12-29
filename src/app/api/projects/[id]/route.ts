import { projectChanges } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { removeProject, updateProject } from "@/server/diary";

type Params = { id: string };

export const PATCH = withUser<Params>(async (userId, request, { id }) =>
  updateProject(userId, id, projectChanges.parse(await request.json())),
);

export const DELETE = withUser<Params>((userId, _request, { id }) => removeProject(userId, id));
