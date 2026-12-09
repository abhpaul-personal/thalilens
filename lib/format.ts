const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatLongDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function formatShortDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  return `${WEEKDAYS[d.getUTCDay()].slice(0, 3)}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function weekdayAbbr(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00Z");
  return WEEKDAYS[d.getUTCDay()].slice(0, 3);
}

export function dayOfMonth(dateStr: string): number {
  return new Date(dateStr + "T00:00:00Z").getUTCDate();
}

// "11 to 17 Dec" for the week calendar header.
export function formatDateRange(fromDate: string, toDate: string): string {
  const from = new Date(fromDate + "T00:00:00Z");
  const to = new Date(toDate + "T00:00:00Z");
  const fromStr = `${from.getUTCDate()} ${MONTHS[from.getUTCMonth()].slice(0, 3)}`;
  const toStr = `${to.getUTCDate()} ${MONTHS[to.getUTCMonth()].slice(0, 3)}`;
  return `${fromStr} to ${toStr}`;
}
