import {
  listTesters,
  listMealsForDate,
  listMealsForDateRange,
  listActivitiesForDate,
  getDayStatus,
  listRefillsForMeal,
  listEventsByNameOnDate,
  countSignupsOnDate,
  listAllDeposits,
  listSkippedMealsForDate,
} from "@/lib/data";
import { SLOTS, usualSlotsOrDefault } from "@/lib/slots";
import { addDaysIST, istDateRangeUtc, dayOfTestFor, isFinishedFor, testWindowStart } from "@/lib/date";
import { TYPO_FLAG_MINUTES_PER_DAY } from "@/lib/met";

const SLOT_ABBR: Record<string, string> = {
  breakfast: "B",
  lunch: "L",
  "evening-snack": "S",
  dinner: "D",
  drinks: "Dr",
};

export type DigestData = { subject: string; html: string; text: string };

export async function buildDigest(date: string): Promise<DigestData> {
  const allTesters = await listTesters();
  // Finished testers (past their own day 7) drop out of the nightly
  // per-tester lines entirely — each tester's window is their own
  // start_date, not one shared test date (B6: rolling per-tester windows).
  const testers = allTesters.filter(
    (t) => t.status === "active" && !isFinishedFor(t.startDate, date)
  );
  const yesterday = addDaysIST(date, -1);

  const perTester = await Promise.all(
    testers.map(async (t) => {
      const [meals, activities, yesterdayMeals, dayStatus, skippedToday] = await Promise.all([
        listMealsForDate(t.id, date),
        listActivitiesForDate(t.id, date),
        listMealsForDate(t.id, yesterday),
        getDayStatus(t.id, date),
        listSkippedMealsForDate(t.id, date),
      ]);
      const usualSlugs = usualSlotsOrDefault(t.usualSlots);
      const allUsualSlotsSkipped =
        usualSlugs.length > 0 && usualSlugs.every((slug) => skippedToday.some((s) => s.slot === slug));
      const refillCounts = await Promise.all(meals.map((m) => listRefillsForMeal(m.id)));
      const refillsCount = refillCounts.reduce((sum, r) => sum + r.length, 0);
      const correctionsCount = meals.filter((m) => m.corrected).length;
      const totalActivityMinutes = activities.reduce((sum, a) => sum + a.minutes, 0);

      const rangeMeals = t.startDate
        ? await listMealsForDateRange(t.id, t.startDate, date)
        : [];
      const photoDays = new Set(
        rangeMeals.filter((m) => m.entryType === "photo").map((m) => m.date)
      ).size;
      const describedDays = new Set(
        rangeMeals.filter((m) => m.entryType === "described").map((m) => m.date)
      ).size;

      return {
        tester: t,
        day: dayOfTestFor(t.startDate, date),
        meals,
        activities,
        dayStatus,
        refillsCount,
        correctionsCount,
        totalActivityMinutes,
        quietToday: meals.length === 0,
        quietTwoDays: meals.length === 0 && yesterdayMeals.length === 0,
        onTrack: photoDays >= 5,
        photoDays,
        describedDays,
        isFasting: Boolean(dayStatus?.isFasting),
        allUsualSlotsSkipped,
      };
    })
  );

  const activeToday = perTester.filter((p) => !p.quietToday);
  const onTrackCount = perTester.filter((p) => p.onTrack).length;

  const slotCounts = SLOTS.map((slot) => ({
    slot,
    count: perTester.filter((p) => p.meals.some((m) => m.slot === slot.slug)).length,
  }));
  const weakestSlot = slotCounts.reduce(
    (min, s) => (s.count < min.count ? s : min),
    slotCounts[0]
  );

  // Part D.4 (SPEC.md): never nudge a tester who marked the day as fasting
  // or skipped every one of their usual slots — "quiet" there is expected,
  // not a drop-off.
  const nudgeToday = perTester.filter(
    (p) => p.quietToday && p.day > 0 && !p.isFasting && !p.allUsualSlotsSkipped
  );
  const nudgeTwoDays = perTester.filter(
    (p) => p.quietTwoDays && p.day > 0 && !p.isFasting && !p.allUsualSlotsSkipped
  );

  const typoFlags = perTester.filter((p) => p.totalActivityMinutes > TYPO_FLAG_MINUTES_PER_DAY);
  const failedEvents = await listEventsByNameOnDate("estimate_failed", istDateRangeUtc(date));
  const newSignupsToday = await countSignupsOnDate(istDateRangeUtc(date));

  // Deposits only exist from day 6 of the earliest-starting tester onward
  // (the founding offer's first possible day) — before that, nothing has
  // been offered yet, so show the "not yet open" message instead of zeros.
  const depositsOpenFrom = addDaysIST(testWindowStart(), 5);
  const allDeposits = date >= depositsOpenFrom ? await listAllDeposits() : [];
  const depositsLine =
    date < depositsOpenFrom
      ? "not yet open (opens 16 Dec)"
      : `${allDeposits.filter((d) => d.deposit.status === "claimed" || d.deposit.status === "confirmed").length} claimed, ${
          allDeposits.filter((d) => d.deposit.status === "confirmed").length
        } confirmed, of ${allDeposits.length} offered`;

  const describedDaysLine = perTester
    .filter((p) => p.describedDays > 0)
    .map((p) => `${p.tester.firstName} (${p.tester.code}): ${p.describedDays} described day(s)`)
    .join("; ");

  const lines: string[] = [];
  lines.push(`Test so far — ${date}`);
  lines.push(`Active today: ${activeToday.length} of ${testers.length} testers`);
  lines.push(`On track for 5 of 7 photo days: ${onTrackCount} of ${testers.length}`);
  lines.push(`Today's weakest slot: ${weakestSlot.slot.label} (${weakestSlot.count} testers)`);
  lines.push(`Deposits so far: ${depositsLine}`);
  lines.push(`New sign-ups today: ${newSignupsToday}`);
  lines.push(`Described-entry days: ${describedDaysLine || "none"}`);
  lines.push("");
  lines.push("Nudge — nothing logged today:");
  lines.push(
    nudgeToday.length > 0
      ? nudgeToday.map((p) => `  ${p.tester.firstName} (${p.tester.code})`).join("\n")
      : "  none"
  );
  lines.push("Nudge — quiet for 2 days in a row:");
  lines.push(
    nudgeTwoDays.length > 0
      ? nudgeTwoDays.map((p) => `  ${p.tester.firstName} (${p.tester.code})`).join("\n")
      : "  none"
  );
  lines.push("");
  lines.push("Per tester:");
  for (const p of perTester) {
    const slotStr = SLOTS.map((s) =>
      p.meals.some((m) => m.slot === s.slug) ? SLOT_ABBR[s.slug] : "-"
    ).join(" ");
    const dayLabel = p.day > 0 ? `Day ${p.day} of 7` : "practice";
    lines.push(
      `  ${p.tester.firstName} (${p.tester.code}) [${dayLabel}]: ${slotStr} | refills ${p.refillsCount} | water ${
        p.dayStatus && !p.dayStatus.waterNotSent ? "sent" : "not sent"
      } | activity ${p.dayStatus && !p.dayStatus.activityNotSent ? "sent" : "not sent"} | corrections ${
        p.correctionsCount
      } | report ${p.dayStatus?.reportViewedAt ? "viewed" : "not viewed"}`
    );
  }
  lines.push("");
  lines.push("Problems:");
  lines.push(
    failedEvents.length > 0
      ? `  ${failedEvents.length} estimate failure(s) today`
      : "  none"
  );
  lines.push(
    typoFlags.length > 0
      ? `  Likely activity typos: ${typoFlags.map((p) => `${p.tester.firstName} (${p.tester.code})`).join(", ")}`
      : "  no likely typos"
  );
  lines.push("");
  lines.push(`A7 (today's reports): /admin/reports?date=${date}`);
  lines.push(`A2 (board): /admin/board?date=${date}`);

  const text = lines.join("\n");
  const html = `<pre style="font-family: -apple-system, sans-serif; white-space: pre-wrap; font-size: 14px;">${escapeHtml(
    text
  )}</pre>`;

  return {
    subject: `ThaliLens Alpha, ${date}: ${activeToday.length} of ${testers.length} testers logged today`,
    html,
    text,
  };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
