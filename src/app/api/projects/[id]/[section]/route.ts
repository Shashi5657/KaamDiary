import { sectionInputs } from "@/lib/schemas";
import { sectionName, withUser } from "@/server/api";
import { createItem, listItems } from "@/server/diary";

type Params = { id: string; section: string };

export const GET = withUser<Params>(async (userId, _request, { id, section }) =>
  listItems(userId, sectionName(section), id),
);

export const POST = withUser<Params>(async (userId, request, { id, section }) => {
  const name = sectionName(section);
  return createItem(userId, name, id, sectionInputs[name].parse(await request.json()));
});
