import { redirect } from "next/navigation";
import { getTesterToken, isAdminSession } from "@/lib/auth";
import {
  getTesterByToken,
  listMealsForDate,
  listActivitiesForDate,
  getDayStatus,
  markReportViewed,
  listSkippedMealsForDate,
} from "@/lib/data";
import {
  todayIST,
  addDaysIST,
  clampToOwnTestDate,
  minutesSinceMidnightIST,
  reportUnlockMinutesIST,
  toIstDateString,
} from "@/lib/date";
import { computeTargets } from "@/lib/targets";
import { computeDailyReport } from "@/lib/report";
import { getWeekCalendarData } from "@/lib/week";
import { usualSlotsOrDefault, suggestedSlotNow } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { Card } from "@/components/ui/Card";
import { ReportView } from "@/components/ReportView";
import { WeekCalendar } from "@/components/WeekCalendar";
import { TesterNavShell } from "@/components/nav/TesterNavBar";
import Link from "next/link";

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; testAfter2130?: string }>;
}) {
  const { date: rawDate, testAfter2130 } = await searchParams;

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  const today = todayIST();
  const createdDate = toIstDateString(tester.createdAt);
  const earliestDate = tester.startDate && createdDate < tester.startDate ? createdDate : tester.startDate;
  const date = clampToOwnTestDate(tester.startDate, rawDate, earliestDate);
  const isToday = date === today;
  const isPracticeDay = Boolean(tester.startDate && date < tester.startDate);
  const prevDate = addDaysIST(date, -1);
  const nextDate = addDaysIST(date, 1);
  const hasPrev = Boolean(earliestDate && prevDate >= earliestDate);
  const hasNext = nextDate <= today;
  const weekData = await getWeekCalendarData(tester);
  const usualSlugs = usualSlotsOrDefault(tester.usualSlots);
  const todaysSkippedForNav = await listSkippedMealsForDate(tester.id, today);
  const suggestedSlot = suggestedSlotNow({
    minutesSinceMidnight: minutesSinceMidnightIST(),
    usualSlugs,
    skippedSlugsToday: todaysSkippedForNav.map((s) => s.slot),
  });
  const snapHref = `/log/${suggestedSlot}?suggested=1`;

  let unlocked = !isToday;
  if (isToday) {
    const dayStatus = await getDayStatus(tester.id, date);
    const isAdmin = await isAdminSession();
    unlocked =
      minutesSinceMidnightIST() >= reportUnlockMinutesIST() ||
      Boolean(dayStatus?.finishedEarly) ||
      (isAdmin && testAfter2130 === "1");
  }

  if (!unlocked) {
    return (
      <TesterNavShell active="week" snapHref={snapHref} weekBadge={false}>
      <Screen>
        <div className="pt-2">
          <Label>Report</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Not ready yet</h1>
        </div>
        <Card>
          <p className="text-[15px] text-ink-2">
            Your report is ready at 9:30 PM, or tap &quot;Finish my day&quot; on Today to see it sooner.
          </p>
        </Card>
        <Link href="/today" className="text-[15px] text-green font-semibold underline self-start">
          Back to Today
        </Link>
      </Screen>
      </TesterNavShell>
    );
  }

  const [mealRows, activityRows, yesterdayActivities, dayStatus, skippedRows] = await Promise.all([
    listMealsForDate(tester.id, date),
    listActivitiesForDate(tester.id, date),
    listActivitiesForDate(tester.id, addDaysIST(date, -1)),
    getDayStatus(tester.id, date),
    listSkippedMealsForDate(tester.id, date),
  ]);

  await markReportViewed(tester.id, date);

  // Part C.1 (SPEC.md): at 21:30, if dinner is neither logged nor skipped,
  // the report leads with a prompt instead of the summary.
  const dinnerLogged = mealRows.some((m) => m.slot === "dinner");
  const dinnerSkipped = skippedRows.some((s) => s.slot === "dinner");
  if (isToday && !dinnerLogged && !dinnerSkipped) {
    return (
      <TesterNavShell active="week" snapHref={snapHref} weekBadge={false}>
      <Screen>
        <div className="pt-2">
          <Label>Report · {date}</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Dinner not logged yet</h1>
        </div>
        <Card>
          <p className="text-[15px] text-ink-2 mb-3">Add it or mark it skipped?</p>
          <div className="flex gap-3">
            <Link
              href="/log/dinner"
              className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2"
            >
              Add dinner
            </Link>
            <Link
              href="/today"
              className="rounded-full border-2 border-green text-green font-semibold text-[14px] px-4 py-2"
            >
              Mark skipped on Today
            </Link>
          </div>
        </Card>
      </Screen>
      </TesterNavShell>
    );
  }

  const targets = computeTargets(tester.sex, tester.goal);
  const report = computeDailyReport({
    date,
    meals: mealRows,
    skippedMeals: skippedRows,
    isFasting: Boolean(dayStatus?.isFasting),
    burnedKcal: activityRows.reduce((sum, a) => sum + a.kcalBurned, 0),
    waterMl: dayStatus?.waterMl ?? 0,
    targets,
    hasActivityToday: activityRows.length > 0,
    hasActivityYesterday: yesterdayActivities.length > 0,
  });

  return (
    <TesterNavShell active="week" snapHref={snapHref} weekBadge={false}>
    <Screen>
      <div className="pt-2">
        <Label>Report · {date}{isPracticeDay ? " (Practice)" : ""}</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">Your day</h1>
      </div>

      <div className="flex items-center justify-between">
        {hasPrev ? (
          <Link href={`/report?date=${prevDate}`} className="text-[14px] text-green font-semibold underline">
            ‹ Previous day
          </Link>
        ) : (
          <span />
        )}
        {hasNext && (
          <Link href={`/report?date=${nextDate}`} className="text-[14px] text-green font-semibold underline">
            Next day ›
          </Link>
        )}
      </div>

      {weekData && (
        <WeekCalendar
          tiles={weekData.tiles}
          practiceTiles={weekData.practiceTiles}
          dayLabel={weekData.dayLabel}
          dateRangeLabel={weekData.dateRangeLabel}
          title={weekData.title}
          targets={targets}
          todayReportUnlocked={unlocked}
          showWeekSummaryLink={weekData.showWeekSummaryLink}
        />
      )}

      <ReportView report={report} testerFirstName={tester.firstName} />
      <Link href="/today" className="text-[15px] text-green font-semibold underline self-start">
        Back to Today
      </Link>
    </Screen>
    </TesterNavShell>
  );
}
