"use client";

import { useCallback } from "react";
import type { Collection } from "@/lib/storage";
import { errorText, useList } from "@/lib/use-list";
import { useProjects } from "./projects-context";
import { useToast } from "./toast";

/**
 * Add, edit and delete for a list of notes, to-dos or questions.
 * `load` says which ones are in the list. It must be stable (useCallback).
 */
export function useItems<Item extends { id: string }, Input>(
  collection: Collection<Item, Input>,
  load: () => Promise<Item[]>,
  itemName: string,
) {
  const toast = useToast();
  const { reload: reloadCounts } = useProjects(); // the numbers in the sidebar and on the tabs
  const { items, error, reload, change } = useList(load);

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
    add: (projectId: string, input: Input) =>
      save(
        () => collection.create(projectId, input),
        (now, item) => [item, ...now],
      ),
    edit: (id: string, changes: Partial<Input>) =>
      save(
        () => collection.update(id, changes),
        (now, item) => now.map((old) => (old.id === id ? item : old)),
      ),
    /** Changes several at once, each in its own way. */
    async editMany(all: { id: string; changes: Partial<Input> }[]) {
      const saved = await save(
        () => Promise.all(all.map(({ id, changes }) => collection.update(id, changes))),
        (now, changed) => now.map((old) => changed.find((item) => item.id === old.id) ?? old),
      );
      // Some may have been saved before one failed, so ask what is really there now.
      if (!saved) await Promise.all([reload(), reloadCounts()]);
      return saved;
    },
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

/** The same for one section of one project. */
export function useSection<Item extends { id: string }, Input>(collection: Collection<Item, Input>, projectId: string, itemName: string) {
  const { add, ...rest } = useItems(collection, useCallback(() => collection.list(projectId), [collection, projectId]), itemName);
  return { ...rest, add: (input: Input) => add(projectId, input) };
}
