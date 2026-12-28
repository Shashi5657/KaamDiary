import { apiStore } from "./api";
import type { DiaryStore } from "./types";

/** The one place that decides where the data lives. */
export const store: DiaryStore = apiStore;

export type { Collection } from "./types";
