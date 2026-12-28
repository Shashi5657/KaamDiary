import { backupSchema } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { exportAll, importAll } from "@/server/diary";

export const GET = withUser((userId) => exportAll(userId));

export const POST = withUser(async (userId, request) => importAll(userId, backupSchema.parse(await request.json())));
