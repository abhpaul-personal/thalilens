const IST_OFFSET_MIN = 5 * 60 + 30;

// Returns today's date as YYYY-MM-DD in Asia/Kolkata, independent of server timezone.
export function todayIST(): string {
  const now = new Date();
  const istMs = now.getTime() + IST_OFFSET_MIN * 60 * 1000;
  const ist = new Date(istMs);
  return ist.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string): number {
  const da = new Date(a + "T00:00:00Z").getTime();
  const db = new Date(b + "T00:00:00Z").getTime();
  return Math.round((db - da) / (1000 * 60 * 60 * 24));
}

export function testStartDate(): string {
  return process.env.TEST_START || "2026-12-11";
}

export function testEndDate(): string {
  return process.env.TEST_END || "2026-12-17";
}

// Day counter for T3: "Day X of 7". Before start, day 0 (practice). After end, clamps to 7.
export function dayOfTest(dateStr: string = todayIST()): number {
  const start = testStartDate();
  const diff = daysBetween(start, dateStr);
  if (diff < 0) return 0;
  return Math.min(diff + 1, 7);
}

export function isBeforeTestStart(dateStr: string = todayIST()): boolean {
  return dayOfTest(dateStr) === 0;
}

export function surveyDate(): string {
  return process.env.SURVEY_DATE || "2026-12-18";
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

export const REPORT_UNLOCK_MINUTES_IST = 21 * 60 + 30;

// A tester may only view their own earlier days within the test window
// (never a future date, never before the test started, never another
// tester's data — ownership itself is enforced by always scoping queries to
// the signed-in tester's id, this just bounds the date).
export function clampToOwnTestDate(dateStr: string | undefined): string {
  const today = todayIST();
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return today;
  if (dateStr > today) return today;
  if (dateStr < testStartDate()) return today;
  return dateStr;
}

// The UTC instant range covering one Asia/Kolkata calendar day, for filtering
// timestamp columns (e.g. events.at) by an IST date string.
export function istDateRangeUtc(dateStr: string): { start: Date; end: Date } {
  const startUtcMs = new Date(dateStr + "T00:00:00Z").getTime() - IST_OFFSET_MIN * 60 * 1000;
  return { start: new Date(startUtcMs), end: new Date(startUtcMs + 24 * 60 * 60 * 1000) };
}
