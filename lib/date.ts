const IST_OFFSET_MIN = 5 * 60 + 30;

// Returns today's date as YYYY-MM-DD in Asia/Kolkata, independent of server timezone.
export function todayIST(): string {
  return toIstDateString(new Date());
}

// Any JS Date (e.g. a timestamp column) as YYYY-MM-DD in Asia/Kolkata.
export function toIstDateString(d: Date): string {
  const istMs = d.getTime() + IST_OFFSET_MIN * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  const da = new Date(a + "T00:00:00Z").getTime();
  const db = new Date(b + "T00:00:00Z").getTime();
  return Math.round((db - da) / (1000 * 60 * 60 * 24));
}

export function addDaysIST(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Minutes since local midnight in Asia/Kolkata, for the 21:30 report gate.
export function minutesSinceMidnightIST(): number {
  const now = new Date();
  const istMs = now.getTime() + IST_OFFSET_MIN * 60 * 1000;
  const ist = new Date(istMs);
  return ist.getUTCHours() * 60 + ist.getUTCMinutes();
}

// SPEC.md section 2's REPORT_TIME ("HH:MM", default 21:30) — read once per
// call rather than cached, same as the other env-driven date functions
// below, so a changed env var takes effect without a code change.
export function reportUnlockMinutesIST(): number {
  const raw = process.env.REPORT_TIME || "21:30";
  const [h, m] = raw.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 21 * 60 + 30;
  return h * 60 + m;
}

// T8 dinner check fires after dinner is logged, or after this time if not.
export const DINNER_CHECK_FALLBACK_MINUTES_IST = 21 * 60;

// --- Late logging (yesterday window) ---
//
// A tester can add, edit, skip or delete entries for yesterday until
// today's REPORT_TIME closes it. No days older than yesterday.

export function yesterdayIST(today: string = todayIST()): string {
  return addDaysIST(today, -1);
}

export function lateWindowOpenNow(): boolean {
  return minutesSinceMidnightIST() < reportUnlockMinutesIST();
}

// How many hours past that date's own REPORT_TIME (21:30 by default) an
// entry logged right now would be — used to stamp meals.hoursLate.
export function hoursLateSinceReportTime(dateStr: string): number {
  const reportInstantUtcMs =
    new Date(dateStr + "T00:00:00Z").getTime() -
    IST_OFFSET_MIN * 60 * 1000 +
    reportUnlockMinutesIST() * 60 * 1000;
  return Math.max(0, (Date.now() - reportInstantUtcMs) / (1000 * 60 * 60));
}

// A tester may add/edit/skip/delete entries for `date` only if it's today,
// or it's yesterday and the late window is still open.
export function isLoggingDateEditable(date: string, today: string = todayIST()): boolean {
  if (date === today) return true;
  return date === yesterdayIST(today) && lateWindowOpenNow();
}

// The UTC instant range covering one Asia/Kolkata calendar day, for filtering
// timestamp columns (e.g. events.at) by an IST date string.
export function istDateRangeUtc(dateStr: string): { start: Date; end: Date } {
  const startUtcMs = new Date(dateStr + "T00:00:00Z").getTime() - IST_OFFSET_MIN * 60 * 1000;
  return { start: new Date(startUtcMs), end: new Date(startUtcMs + 24 * 60 * 60 * 1000) };
}

// --- B6: rolling per-tester 7-day windows ---
//
// Each tester has their own start_date (their personal day 1), set at
// sign-up or by the admin, instead of one fixed test window. These
// constants only bound sign-up/admin dates and the digest's run window —
// a tester's own day counter, practice flag, report range, dinner-check
// days, founding-offer day and survey day are all computed from their own
// start_date via the *For functions below.

export function testWindowStart(): string {
  return process.env.TEST_WINDOW_START || "2026-12-11";
}

export function testWindowEnd(): string {
  return process.env.TEST_WINDOW_END || "2026-12-31";
}

// No tester may start late enough that their 7 days (plus the day-8 survey)
// would run past testWindowEnd().
export function latestStartDate(): string {
  return process.env.LATEST_START_DATE || "2026-12-24";
}

// The digest keeps running one extra day past testWindowEnd() so the last
// possible joiner's day-8 survey nudge still gets a nightly email.
export function digestWindowEnd(): string {
  return addDaysIST(testWindowEnd(), 1);
}

// Default start_date for a newly created or signed-up tester: tomorrow,
// clamped into [testWindowStart(), latestStartDate()].
export function defaultStartDate(createdOnDate: string = todayIST()): string {
  const tomorrow = addDaysIST(createdOnDate, 1);
  const earliest = testWindowStart();
  const latest = latestStartDate();
  const candidate = tomorrow < earliest ? earliest : tomorrow;
  return candidate > latest ? latest : candidate;
}

// Day counter for T3: "Day X of 7", relative to this tester's own start_date.
// Before their start, day 0 (practice). After their 7th day, clamps to 7.
export function dayOfTestFor(startDate: string | null, dateStr: string = todayIST()): number {
  if (!startDate) return 0;
  const diff = daysBetween(startDate, dateStr);
  if (diff < 0) return 0;
  return Math.min(diff + 1, 7);
}

export function isBeforeStartFor(startDate: string | null, dateStr: string = todayIST()): boolean {
  return dayOfTestFor(startDate, dateStr) === 0;
}

// True once this tester's 7th day has fully passed.
export function isFinishedFor(startDate: string | null, dateStr: string = todayIST()): boolean {
  if (!startDate) return false;
  return daysBetween(startDate, dateStr) > 6;
}

export function dinnerCheckDatesFor(startDate: string): [string, string] {
  return [addDaysIST(startDate, 2), addDaysIST(startDate, 5)];
}

export function foundingOfferDateFor(startDate: string): string {
  return addDaysIST(startDate, 5);
}

export function surveyDateFor(startDate: string): string {
  return addDaysIST(startDate, 7);
}

// A tester may only view their own earlier days within their own window
// (never a future date, never before their own start — ownership itself is
// enforced by always scoping queries to the signed-in tester's id, this
// just bounds the date). `earliestDate`, when given (the week calendar's
// practice-days range), loosens the floor below `startDate` so practice
// days can be viewed too — it's still never a future date.
export function clampToOwnTestDate(
  startDate: string | null,
  dateStr: string | undefined,
  earliestDate?: string | null
): string {
  const today = todayIST();
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return today;
  if (dateStr > today) return today;
  const floor = earliestDate && (!startDate || earliestDate < startDate) ? earliestDate : startDate;
  if (floor && dateStr < floor) return today;
  return dateStr;
}
