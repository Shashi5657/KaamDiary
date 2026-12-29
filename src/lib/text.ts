const plain = (text: string) => text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** True if every word of the search is somewhere in the texts, in any order. */
export function matches(search: string, ...texts: string[]) {
  const all = plain(texts.join("\n"));
  return plain(search)
    .split(/\s+/)
    .every((word) => all.includes(word));
}

/** How good a match is: 3 if the text starts with the search, 2 if words in it do, 1 if it is inside a word, 0 if it isn't there. */
export function rank(search: string, text: string) {
  if (!matches(search, text)) return 0;
  if (plain(text).trim().startsWith(plain(search))) return 3;
  const starts = plain(text).split(/[^\p{L}\p{M}\p{N}]+/u);
  return plain(search).split(/\s+/).every((word) => starts.some((start) => start.startsWith(word))) ? 2 : 1;
}

const UNITS = [
  ["year", 365 * 24 * 60],
  ["month", 30 * 24 * 60],
  ["week", 7 * 24 * 60],
  ["day", 24 * 60],
  ["hour", 60],
  ["minute", 1],
] as const;

/** "2 hours ago", "yesterday", "3 weeks ago". */
export function ago(time: number) {
  const minutes = (Date.now() - time) / 60_000;
  for (const [unit, size] of UNITS)
    if (minutes >= size) return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.floor(minutes / size), unit);
  return "just now";
}

export const day = (time: number) =>
  new Date(time).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
