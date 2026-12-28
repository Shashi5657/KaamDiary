import { sectionInputs, sectionItems } from "@/lib/schemas";
import { sectionName, withUser } from "@/server/api";
import { removeItem, restoreItem, updateItem } from "@/server/diary";

type Params = { section: string; id: string };

export const PATCH = withUser<Params>(async (userId, request, { section, id }) => {
  const name = sectionName(section);
  return updateItem(userId, name, id, sectionInputs[name].partial().parse(await request.json()));
});

export const DELETE = withUser<Params>(async (userId, _request, { section, id }) =>
  removeItem(userId, sectionName(section), id),
);

/** Undo: puts a deleted item back with the same id and dates. */
export const PUT = withUser<Params>(async (userId, request, { section, id }) => {
  const name = sectionName(section);
  await restoreItem(userId, name, { ...sectionItems[name].parse(await request.json()), id });
});
