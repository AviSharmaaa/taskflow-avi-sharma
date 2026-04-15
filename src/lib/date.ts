// The API carries two shapes: calendar dates (`due_date` — "YYYY-MM-DD",
// wall-clock, no timezone) and timestamps (`created_at` — full ISO-8601).
// `new Date("YYYY-MM-DD")` parses as UTC midnight, which renders as the prior
// day for users west of UTC. These helpers parse calendar dates as local
// midnight so "Apr 20" stays "Apr 20" everywhere, while timestamps are still
// treated as instants and rendered in the viewer's locale.

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const DATE_FMT = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function parse(value: string): Date | null {
  const cal = CALENDAR_DATE.exec(value);
  if (cal) return new Date(Number(cal[1]), Number(cal[2]) - 1, Number(cal[3]));
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const d = parse(value);
  return d ? DATE_FMT.format(d) : "";
}

export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return "";
  if (CALENDAR_DATE.test(value)) return value;
  const d = parse(value);
  if (!d) return "";
  // Use local Y-M-D so the <input type="date"> matches what the user sees.
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isPastDate(value: string | null | undefined): boolean {
  if (!value) return false;
  const target = parse(value);
  if (!target) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return target.getTime() < today.getTime();
}
