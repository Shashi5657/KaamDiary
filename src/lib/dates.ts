/**
 * A due date is a day on the calendar, written "2026-12-29", and not a moment in time. That way it
 * stays the same day in every time zone. Written like this, days also sort and compare as text.
 */
export type Day = string;

const two = (n: number) => String(n).padStart(2, "0");

/** The day it is for the person using this device. */
export const dayOf = (date: Date): Day => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

function parts(day: Day) {
  const [year, month, date] = day.split("-").map(Number);
  return [year, month - 1, date] as const;
}

export function addDays(day: Day, amount: number): Day {
  const [year, month, date] = parts(day);
  return dayOf(new Date(year, month, date + amount));
}

/** Counted in UTC, where every day has 24 hours, so a clock change can't make it off by one. */
export const daysBetween = (from: Day, to: Day) => (Date.UTC(...parts(to)) - Date.UTC(...parts(from))) / 86_400_000;

export function nextMonday(today: Day): Day {
  const weekday = new Date(...parts(today)).getDay(); // Sunday is 0
  return addDays(today, (8 - weekday) % 7 || 7);
}

const show = (day: Day, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", options).format(new Date(...parts(day)));

export const longDay = (day: Day) => show(day, { weekday: "long", day: "numeric", month: "long" });

/** How people say it: "Today", "Tomorrow", "Friday", "12 Jan", "2 days late". */
export function dueText(due: Day, today: Day) {
  const days = daysBetween(today, due);
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 0) return days === -1 ? "1 day late" : `${-days} days late`;
  if (days < 7) return show(due, { weekday: "long" });
  return show(due, { day: "numeric", month: "short", year: due.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" });
}
