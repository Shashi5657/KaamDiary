import type { CSSProperties } from "react";

/** Every color carries white text at a contrast of at least 4.5. `dark` is for hover, `tint` for soft backgrounds. */
export const COLORS = {
  violet: { solid: "#7c4ddb", dark: "#6538bf", tint: "#f1ecfd" },
  blue: { solid: "#1f6fd1", dark: "#175aad", tint: "#e6f0fc" },
  teal: { solid: "#0b7d77", dark: "#07645f", tint: "#def3f1" },
  green: { solid: "#2c7f3f", dark: "#216531", tint: "#e4f4e7" },
  gold: { solid: "#94660a", dark: "#775105", tint: "#fbf0d5" },
  orange: { solid: "#c5480f", dark: "#a0380a", tint: "#fdebe1" },
  rose: { solid: "#cf3164", dark: "#ab224e", tint: "#fce8ee" },
  slate: { solid: "#566176", dark: "#434c5e", tint: "#eaedf2" },
} as const;

export type ProjectColor = keyof typeof COLORS;
export const COLOR_NAMES = Object.keys(COLORS) as [ProjectColor, ...ProjectColor[]];

/** Projects made before colors existed have none, so they get a steady one from their id. */
export function colorOf(project: { id: string; color: ProjectColor | null }): ProjectColor {
  if (project.color) return project.color;
  let sum = 0;
  for (const letter of project.id) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return COLOR_NAMES[sum % COLOR_NAMES.length];
}

/** The color used least so far, so new projects are easy to tell apart. */
export function nextColor(projects: { id: string; color: ProjectColor | null }[]): ProjectColor {
  const used = projects.map(colorOf);
  const times = (name: ProjectColor) => used.filter((u) => u === name).length;
  return COLOR_NAMES.reduce((best, name) => (times(name) < times(best) ? name : best));
}

/** Everything inside an element with this style uses the project's color wherever the app uses its brand color. */
export function themeOf(name: ProjectColor) {
  const { solid, dark, tint } = COLORS[name];
  return { "--color-brand": solid, "--color-brand-dark": dark, "--color-brand-tint": tint } as CSSProperties;
}
