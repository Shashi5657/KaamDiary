import { z } from "zod";
import { day } from "@/lib/schemas";
import { withUser } from "@/server/api";
import { startDemo } from "@/server/demo";

/** Fills the account of a guest who just started the demo. It does nothing for other accounts. */
export const POST = withUser(async (userId, request) => startDemo(userId, z.object({ today: day }).parse(await request.json()).today));
