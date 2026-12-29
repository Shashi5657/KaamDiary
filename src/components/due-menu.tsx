"use client";

import { CalendarDays, CalendarX } from "lucide-react";
import { useState } from "react";
import { addDays, dueText, longDay, nextMonday, type Day } from "@/lib/dates";
import { useToday } from "@/lib/use-today";
import { Menu, MenuItem } from "./menu";
import { Button } from "./ui";

/** Late dates are red, today's are in the project's color, and later ones stay quiet. */
function tone(due: Day, today: Day) {
  if (due < today) return "bg-danger-tint text-danger";
  if (due === today) return "bg-brand-tint text-brand-dark";
  return "bg-page text-soft";
}

/** Shows the due date, or a calendar icon if there is none. A click opens the choices. */
export function DueMenu({
  due,
  onPick,
  iconOnly = !due,
  panelClass = "right-0 top-full mt-1",
}: {
  due: Day | null;
  onPick: (due: Day | null) => void;
  /** For places that already say the date, such as the "Today" group. */
  iconOnly?: boolean;
  panelClass?: string;
}) {
  const today = useToday();
  if (!today) return null;

  return (
    <Menu
      label={due ? `Due ${dueText(due, today)}, ${longDay(due)}. Change` : "Set a due date"}
      panelClass={panelClass}
      buttonClass={
        due && !iconOnly
          ? `inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium whitespace-nowrap transition hover:brightness-95 ${tone(due, today)}`
          : "inline-flex size-9 items-center justify-center rounded-lg text-soft transition-colors hover:bg-page hover:text-ink"
      }
      button={
        due && !iconOnly ? (
          <>
            <CalendarDays size={15} /> {dueText(due, today)}
          </>
        ) : (
          <CalendarDays size={17} />
        )
      }
    >
      <Choices due={due} today={today} onPick={onPick} />
    </Menu>
  );
}

function Choices({ due, today, onPick }: { due: Day | null; today: Day; onPick: (due: Day | null) => void }) {
  const [other, setOther] = useState(due ?? "");
  const quick = [
    ["Today", today],
    ["Tomorrow", addDays(today, 1)],
    ["Next week", nextMonday(today)],
  ] as const;

  return (
    <div className="w-60">
      {quick.map(([name, day]) => (
        <button
          key={name}
          type="button"
          aria-pressed={due === day}
          onClick={() => onPick(day)}
          className="flex h-9 w-full items-center justify-between rounded-lg px-2.5 text-sm font-medium transition-colors hover:bg-page aria-pressed:bg-brand-tint aria-pressed:text-brand-dark"
        >
          {name}
          <span className="font-normal text-soft">{longDay(day).replace(/^(\w{3})\w*/, "$1").replace(/(\w{3})\w*$/, "$1")}</span>
        </button>
      ))}
      <hr className="my-1.5 border-line" />
      {/* Saved with the button, not while typing: a half-typed year is also a valid date. */}
      <div className="flex gap-1.5 p-1">
        <input
          type="date"
          aria-label="Another date"
          min="2000-01-01"
          max="2100-12-31"
          value={other}
          onChange={(e) => setOther(e.target.value)}
          className="field h-9 min-w-0 flex-1 px-2 py-0 text-sm"
        />
        <Button className="h-9 px-3 text-sm" disabled={other < "2000-01-01" || other > "2100-12-31" || other === due} onClick={() => onPick(other)}>
          Set
        </Button>
      </div>
      {due && (
        <MenuItem icon={<CalendarX />} onClick={() => onPick(null)}>
          Remove due date
        </MenuItem>
      )}
    </div>
  );
}
