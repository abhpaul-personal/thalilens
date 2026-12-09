import Link from "next/link";
import {
  listTesters,
  listAllMeals,
  listAllRefills,
  listAllDinnerChecks,
  listAllDeposits,
  listAllSkippedMeals,
  listDayStatusRangeForTester,
} from "@/lib/data";
import { todayIST, dayOfTestFor, isBeforeStartFor, isFinishedFor, addDaysIST } from "@/lib/date";
import { computeDinnerReferenceKcal } from "@/lib/dinner";
import { SLOTS, usualSlotsOrDefault } from "@/lib/slots";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { Bar } from "@/components/ui/Bar";

export const dynamic = "force-dynamic";

const EXPORT_TABLES = [
  "testers",
  "consents",
  "meals",
  "refills",
  "activities",
  "day_status",
  "dinner_checks",
  "deposits",
  "survey_responses",
  "spot_checks",
  "events",
  "signups",
  "digest_log",
  "skipped_meals",
];

export default async function AdminResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ include?: string }>;
}) {
  const { include } = await searchParams;
  const includeAll = include === "all";

  const today = todayIST();
  const allTesters = await listTesters();
  const testers = includeAll ? allTesters : allTesters.filter((t) => t.includeInResults);

  const [allMeals, allRefills, allDinnerChecks, allDeposits, allSkippedMeals] = await Promise.all([
    listAllMeals(),
    listAllRefills(),
    listAllDinnerChecks(),
    listAllDeposits(),
    listAllSkippedMeals(),
  ]);

  const testerIds = new Set(testers.map((t) => t.id));
  const meals = allMeals.filter((m) => testerIds.has(m.testerId));
  const refillCountByMeal = new Map<string, number>();
  for (const r of allRefills) {
    refillCountByMeal.set(r.mealId, (refillCountByMeal.get(r.mealId) ?? 0) + 1);
  }

  // Finished / in progress / not started.
  let finished = 0;
  let inProgress = 0;
  let notStarted = 0;
  for (const t of testers) {
    if (!t.startDate || isBeforeStartFor(t.startDate, today)) notStarted++;
    else if (isFinishedFor(t.startDate, today)) finished++;
    else inProgress++;
  }

  // Pass mark 1 (SPEC.md, Part D.2): days with at least one same-day photo
  // entry, out of 7 — fasting days are excused and come out of the 7-day
  // count entirely. A second figure (photoOrLateDays) also counts late
  // entries, shown only for comparison — "on track" itself still means
  // same-day logging.
  let onTrackCount = 0;
  const perTesterPhotoDays = new Map<
    string,
    { onTime: number; withLate: number; denominator: number; fastingDaysCount: number }
  >();
  for (const t of testers) {
    if (!t.startDate) continue;
    const mealsForTester = meals.filter((m) => m.testerId === t.id && m.date >= t.startDate! && !m.isPractice);
    const photoDaysOnTime = new Set(
      mealsForTester.filter((m) => m.entryType === "photo" && !m.isLate).map((m) => m.date)
    ).size;
    const photoDaysWithLate = new Set(
      mealsForTester.filter((m) => m.entryType === "photo").map((m) => m.date)
    ).size;
    const dayStatusRows = await listDayStatusRangeForTester(t.id, t.startDate, today);
    const fastingDaysCount = dayStatusRows.filter((d) => d.isFasting).length;
    const elapsedDays = Math.min(dayOfTestFor(t.startDate, today) || 0, 7);
    const denominator = Math.max(0, elapsedDays - fastingDaysCount);
    perTesterPhotoDays.set(t.id, { onTime: photoDaysOnTime, withLate: photoDaysWithLate, denominator, fastingDaysCount });
    if (denominator > 0 && photoDaysOnTime / denominator >= 5 / 7) onTrackCount++;
  }
  const passMark1Pct = testers.length > 0 ? Math.round((onTrackCount / testers.length) * 100) : 0;

  // Pass mark 2: dinner checks on meals with a refill, true value inside
  // the estimated range (admin-confirmed in A4), checked against both the
  // current and the initial estimate.
  const checksOnRefilledMeals = allDinnerChecks.filter(
    (c) => testerIds.has(c.check.testerId) && c.meal && (refillCountByMeal.get(c.meal.id) ?? 0) > 0
  );
  const confirmedChecks = checksOnRefilledMeals.filter((c) => c.check.insideRange !== null);
  const insideCurrentCount = confirmedChecks.filter((c) => c.check.insideRange === true).length;
  const insideInitialCount = checksOnRefilledMeals.filter((c) => {
    if (!c.meal) return false;
    const refKcal = computeDinnerReferenceKcal(c.check.counts);
    const init = c.meal.initialEstimate;
    return refKcal >= init.calories_range[0] && refKcal <= init.calories_range[1];
  }).length;
  const passMark2CurrentPct =
    confirmedChecks.length > 0 ? Math.round((insideCurrentCount / confirmedChecks.length) * 100) : null;
  const passMark2InitialPct =
    checksOnRefilledMeals.length > 0
      ? Math.round((insideInitialCount / checksOnRefilledMeals.length) * 100)
      : null;

  // Pass mark 3 (SPEC.md, Part D.3): logging rate per slot, using only each
  // tester's usual slots, across every tester-day elapsed so far in their
  // own window. A skipped slot is excused from the denominator (skipped
  // is not missed) rather than counted against the rate.
  const skippedForIncluded = allSkippedMeals.filter((s) => testerIds.has(s.testerId));
  const slotLoggedDays = new Map<string, number>();
  const slotTotalDays = new Map<string, number>();
  const slotSkipReasons = new Map<string, Map<string, number>>();
  const lateBySlot = new Map<string, number>();
  for (const s of SLOTS) {
    slotLoggedDays.set(s.slug, 0);
    slotTotalDays.set(s.slug, 0);
    slotSkipReasons.set(s.slug, new Map());
    lateBySlot.set(s.slug, 0);
  }
  for (const t of testers) {
    if (!t.startDate) continue;
    const usualSlugs = usualSlotsOrDefault(t.usualSlots);
    const elapsedDays = Math.min(dayOfTestFor(t.startDate, today) || 0, 7);
    for (let d = 1; d <= elapsedDays; d++) {
      const date = addDaysIST(t.startDate, d - 1);
      for (const s of SLOTS) {
        if (!usualSlugs.includes(s.slug)) continue;
        const skip = skippedForIncluded.find(
          (sk) => sk.testerId === t.id && sk.date === date && sk.slot === s.slug
        );
        if (skip) {
          const reasons = slotSkipReasons.get(s.slug)!;
          reasons.set(skip.reason, (reasons.get(skip.reason) ?? 0) + 1);
          continue; // excused, not counted in the denominator
        }
        slotTotalDays.set(s.slug, (slotTotalDays.get(s.slug) ?? 0) + 1);
        const slotMeals = meals.filter((m) => m.testerId === t.id && m.date === date && m.slot === s.slug);
        if (slotMeals.length > 0) {
          slotLoggedDays.set(s.slug, (slotLoggedDays.get(s.slug) ?? 0) + 1);
          if (slotMeals.some((m) => m.isLate)) {
            lateBySlot.set(s.slug, (lateBySlot.get(s.slug) ?? 0) + 1);
          }
        }
      }
    }
  }
  const slotRates = SLOTS.map((s) => {
    const total = slotTotalDays.get(s.slug) ?? 0;
    const loggedN = slotLoggedDays.get(s.slug) ?? 0;
    return { slot: s, rate: total > 0 ? loggedN / total : 0, flagged: total > 0 && loggedN / total < 0.4 };
  });

  // Part D.5: late entries per tester and per slot, skip reasons, fasting days.
  const lateByTester = testers
    .map((t) => ({ t, count: meals.filter((m) => m.testerId === t.id && m.isLate).length }))
    .filter((x) => x.count > 0);
  const fastingDaysByTester = testers
    .map((t) => ({ t, days: perTesterPhotoDays.get(t.id)?.fastingDaysCount ?? 0 }))
    .filter((x) => x.days > 0);

  // Pass mark 4: deposits confirmed received (claimed shown separately).
  const depositsForIncluded = allDeposits.filter((d) => testerIds.has(d.deposit.testerId));
  const confirmedDeposits = depositsForIncluded.filter((d) => d.deposit.status === "confirmed").length;
  const claimedOnlyDeposits = depositsForIncluded.filter((d) => d.deposit.status === "claimed").length;
  const passMark4Pct = testers.length > 0 ? Math.round((confirmedDeposits / testers.length) * 100) : 0;

  const correctedCount = meals.filter((m) => m.corrected).length;
  const correctionRatePct = meals.length > 0 ? Math.round((correctedCount / meals.length) * 100) : 0;
  const mealsWithRefillCount = meals.filter((m) => (refillCountByMeal.get(m.id) ?? 0) > 0).length;
  const refillRatePct = meals.length > 0 ? Math.round((mealsWithRefillCount / meals.length) * 100) : 0;
  const describedCount = meals.filter((m) => m.entryType === "described").length;

  const describedByTester = testers
    .map((t) => ({
      t,
      days: new Set(meals.filter((m) => m.testerId === t.id && m.entryType === "described").map((m) => m.date))
        .size,
    }))
    .filter((x) => x.days > 0);

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A6</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Results</h1>
          </div>
          <Link href="/admin/board" className="text-[13px] text-green font-semibold underline">
            Board
          </Link>
        </div>

        <Card className="flex items-center justify-between">
          <p className="text-[15px] text-ink-2">
            Showing {testers.length} of {allTesters.length} testers
            {includeAll ? "" : " (demo and T0x internal testers excluded)"}.
          </p>
          <Link
            href={includeAll ? "/admin/results" : "/admin/results?include=all"}
            className="text-[13px] text-green font-semibold underline shrink-0"
          >
            {includeAll ? "Exclude demo/T0x" : "Include all"}
          </Link>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Finished / in progress / not started</h2>
          <p className="text-[15px] text-ink-2">
            {finished} finished · {inProgress} in progress · {notStarted} not started
          </p>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">
            Pass mark 1 — photo logging (target 60% of testers on ≥5 of 7 days)
          </h2>
          <p className="text-[34px] font-bold text-green">{passMark1Pct}%</p>
          <p className="text-[14px] text-ink-2">
            {onTrackCount} of {testers.length} testers on track (same-day photo entries; fasting days excused).
            Including late entries: {" "}
            {
              testers.filter((t) => {
                const d = perTesterPhotoDays.get(t.id);
                return d && d.denominator > 0 && d.withLate / d.denominator >= 5 / 7;
              }).length
            }{" "}
            of {testers.length} (for comparison only).
          </p>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">
            Pass mark 2 — dinner check accuracy (target 60% inside range)
          </h2>
          <p className="text-[34px] font-bold text-green">
            {passMark2CurrentPct !== null ? `${passMark2CurrentPct}%` : "—"}
          </p>
          <p className="text-[14px] text-ink-2">
            {confirmedChecks.length} admin-confirmed dinner checks on refilled meals (vs current estimate).{" "}
            vs initial estimate: {passMark2InitialPct !== null ? `${passMark2InitialPct}%` : "—"} of{" "}
            {checksOnRefilledMeals.length}.
          </p>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">
            Pass mark 3 — slot drop-off (flag under 40% logged, usual slots only, skipped excused)
          </h2>
          <div className="flex flex-col gap-3">
            {slotRates.map(({ slot, rate, flagged }) => {
              const reasons = slotSkipReasons.get(slot.slug);
              const reasonsStr = reasons
                ? Array.from(reasons.entries())
                    .map(([reason, count]) => `${reason}: ${count}`)
                    .join(", ")
                : "";
              return (
                <div key={slot.slug}>
                  <div className="flex justify-between text-[14px] mb-1">
                    <span className={flagged ? "text-alert font-semibold" : ""}>{slot.label}</span>
                    <span className="text-ink-2">{Math.round(rate * 100)}%</span>
                  </div>
                  <Bar fraction={rate} colorClassName={flagged ? "bg-alert" : "bg-green"} />
                  {reasonsStr && <p className="text-[12px] text-ink-2 mt-1">Skipped — {reasonsStr}</p>}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Late entries and fasting days</h2>
          <ul className="text-[15px] text-ink-2 flex flex-col gap-1">
            <li>
              Late entries by slot:{" "}
              {SLOTS.map((s) => `${s.label}: ${lateBySlot.get(s.slug) ?? 0}`).join(", ")}
            </li>
            <li>
              Late entries by tester:{" "}
              {lateByTester.length > 0
                ? lateByTester.map((x) => `${x.t.firstName} (${x.t.code}): ${x.count}`).join("; ")
                : "none"}
            </li>
            <li>
              Fasting days:{" "}
              {fastingDaysByTester.length > 0
                ? fastingDaysByTester.map((x) => `${x.t.firstName} (${x.t.code}): ${x.days}`).join("; ")
                : "none"}
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">
            Pass mark 4 — founding deposits (target 20% confirmed)
          </h2>
          <p className="text-[34px] font-bold text-green">{passMark4Pct}%</p>
          <p className="text-[14px] text-ink-2">
            {confirmedDeposits} confirmed of {testers.length} testers · {claimedOnlyDeposits} claimed,
            awaiting confirmation.
          </p>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Other</h2>
          <ul className="text-[15px] text-ink-2 flex flex-col gap-1">
            <li>Correction rate: {correctionRatePct}% of meals ({correctedCount} of {meals.length})</li>
            <li>Refill use: {refillRatePct}% of meals had at least one refill</li>
            <li>Described entries: {describedCount} total
              {describedByTester.length > 0 && (
                <>
                  {" "}
                  —{" "}
                  {describedByTester
                    .map((x) => `${x.t.firstName} (${x.t.code}): ${x.days} day(s)`)
                    .join("; ")}
                </>
              )}
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">CSV export</h2>
          <div className="flex flex-wrap gap-3">
            {EXPORT_TABLES.map((t) => (
              <a
                key={t}
                href={`/admin/export/${t}`}
                className="text-[14px] text-green font-semibold underline"
              >
                {t}.csv
              </a>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}
