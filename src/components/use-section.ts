"use client";

import { useCallback } from "react";
import type { Collection } from "@/lib/storage";
import { errorText, useList } from "@/lib/use-list";
import { useToast } from "./toast";

/** List, add, edit and delete for one section of a project. */
export function useSection<Item extends { id: string }, Input>(
  collection: Collection<Item, Input>,
  projectId: string,
  itemName: string,
) {
  const toast = useToast();
  const { items, error, reload } = useList(useCallback(() => collection.list(projectId), [collection, projectId]));

  /** Runs a change, then loads the list again. Returns false if it failed, so the form can keep its text. */
  async function change(work: () => Promise<unknown>) {
    try {
      await work();
      await reload();
      return true;
    } catch (e) {
      toast({ text: `Not saved. ${errorText(e)}` });
      return false;
    }
  }

  return {
    items,
    error,
    add: (input: Input) => change(() => collection.create(projectId, input)),
    edit: (id: string, changes: Partial<Input>) => change(() => collection.update(id, changes)),
    async remove(item: Item) {
      if (await change(() => collection.remove(item.id))) {
        toast({ text: `${itemName} deleted`, undo: () => void change(() => collection.restore(item)) });
      }
    },
  };
}
