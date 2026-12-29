"use client";

import { useCallback } from "react";
import type { Collection } from "@/lib/storage";
import { errorText, useList } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";

/** List, add, edit and delete for one section of a project. */
export function useSection<Item extends { id: string }, Input>(
  collection: Collection<Item, Input>,
  projectId: string,
  itemName: string,
) {
  const toast = useToast();
  const { reload: reloadCounts } = useProjects(); // the numbers in the sidebar and on the tabs
  const { items, error, reload, change } = useList(useCallback(() => collection.list(projectId), [collection, projectId]));

  /**
   * Saves something, then shows the result. Returns false if it failed, so the form can keep its text.
   * `show` updates the list on screen, which saves a second trip to the server.
   */
  async function save<Result>(work: () => Promise<Result>, show: (items: Item[], result: Result) => Item[]) {
    try {
      const result = await work();
      if (items) change((now) => show(now, result));
      else await reload();
      void reloadCounts();
      return true;
    } catch (e) {
      toast({ text: `Not saved. ${errorText(e)}` });
      return false;
    }
  }

  return {
    items,
    error,
    reload,
    add: (input: Input) =>
      save(
        () => collection.create(projectId, input),
        (now, item) => [item, ...now],
      ),
    edit: (id: string, changes: Partial<Input>) =>
      save(
        () => collection.update(id, changes),
        (now, item) => now.map((old) => (old.id === id ? item : old)),
      ),
    async remove(item: Item) {
      const undo = () => void collection.restore(item).then(() => Promise.all([reload(), reloadCounts()]), (e) => toast({ text: errorText(e) }));
      const removed = await save(
        () => collection.remove(item.id),
        (now) => now.filter((old) => old.id !== item.id),
      );
      if (removed) toast({ text: `${itemName} deleted`, undo });
    },
  };
}
