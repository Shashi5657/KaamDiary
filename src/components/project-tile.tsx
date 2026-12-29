import { colorOf, COLORS } from "@/lib/colors";
import type { Project } from "@/lib/types";

const SIZES = {
  xs: "size-4 rounded-sm text-[10px]",
  sm: "size-6 rounded-md text-xs",
  md: "size-9 rounded-lg text-base",
  lg: "size-12 rounded-xl text-xl",
};

/** The first letter on the project's color, so it can be found without reading. */
export function ProjectTile({ project, size = "sm" }: { project: Project; size?: keyof typeof SIZES }) {
  const letter = [...project.title.trim()][0]?.toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold text-white ${SIZES[size]}`}
      style={{ backgroundColor: COLORS[colorOf(project)].solid }}
    >
      {letter}
    </span>
  );
}
