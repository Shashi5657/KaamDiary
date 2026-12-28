import { indexedDbStore } from "./indexeddb";
import type { DiaryStore } from "./types";

/** Phase 2: point this one line at a store that talks to the API. */
export const store: DiaryStore = indexedDbStore;

export type { Collection } from "./types";
