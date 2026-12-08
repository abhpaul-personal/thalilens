import Link from "next/link";
import {
  listTesters,
  listAllMeals,
  listAllRefills,
  listAllDinnerChecks,
  listAllDeposits,
} from "@/lib/data";
import { todayIST, dayOfTestFor, isBeforeStartFor, isFinishedFor, addDaysIST } from "@/lib/date";
import { computeDinnerReferenceKcal } from "@/lib/dinner";
import { SLOTS } from "@/lib/slots";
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

  const [allMeals, allRefills, allDinnerChecks, allDeposits] = await Promise.all([
    listAllMeals(),
    listAllRefills(),
    listAllDinnerChecks(),
    listAllDeposits(),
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

  // Pass mark 1: photo entries (not described, not practice) on >=5 of 7
  // days, per tester over their own window so far.
  let onTrackCount = 0;
  const perTesterPhotoDays = new Map<string, number>();
  for (const t of testers) {
    if (!t.startDate) continue;
    const mealsForTester = meals.filter((m) => m.testerId === t.id && m.date >= t.startDate! && !m.isPractice);
    const photoDays = new Set(
      mealsForTester.filter((m) => m.entryType === "photo").map((m) => m.date)
    ).size;
    perTesterPhotoDays.set(t.id, photoDays);
    if (photoDays >= 5) onTrackCount++;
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

  // Pass mark 3: logging rate per slot, across every tester-day elapsed so
  // far in each tester's own window.
  const slotLoggedDays = new Map<string, number>();
  const slotTotalDays = new Map<string, number>();
  for (const s of SLOTS) {
    slotLoggedDays.set(s.slug, 0);
    slotTotalDays.set(s.slug, 0);
  }
  for (const t of testers) {
    if (!t.startDate) continue;
    const elapsedDays = Math.min(dayOfTestFor(t.startDate, today) || 0, 7);
    for (let d = 1; d <= elapsedDays; d++) {
      const date = addDaysIST(t.startDate, d - 1);
      for (const s of SLOTS) {
        slotTotalDays.set(s.slug, (slotTotalDays.get(s.slug) ?? 0) + 1);
        const logged = meals.some((m) => m.testerId === t.id && m.date === date && m.slot === s.slug);
        if (logged) slotLoggedDays.set(s.slug, (slotLoggedDays.get(s.slug) ?? 0) + 1);
      }
    }
  }
  const slotRates = SLOTS.map((s) => {
    const total = slotTotalDays.get(s.slug) ?? 0;
    const loggedN = slotLoggedDays.get(s.slug) ?? 0;
    return { slot: s, rate: total > 0 ? loggedN / total : 0, flagged: total > 0 && loggedN / total < 0.4 };
  });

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
          <p className="text-[14px] text-ink-2">{onTrackCount} of {testers.length} testers on track.</p>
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
            Pass mark 3 — slot drop-off (flag under 40% logged)
          </h2>
          <div className="flex flex-col gap-3">
            {slotRates.map(({ slot, rate, flagged }) => (
              <div key={slot.slug}>
                <div className="flex justify-between text-[14px] mb-1">
                  <span className={flagged ? "text-alert font-semibold" : ""}>{slot.label}</span>
                  <span className="text-ink-2">{Math.round(rate * 100)}%</span>
                </div>
                <Bar fraction={rate} colorClassName={flagged ? "bg-alert" : "bg-green"} />
              </div>
            ))}
          </div>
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
