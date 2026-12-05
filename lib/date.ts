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
