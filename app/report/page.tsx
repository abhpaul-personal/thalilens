import { redirect } from "next/navigation";
import { getTesterToken, isAdminSession } from "@/lib/auth";
import { getTesterByToken, listMealsForDate, listActivitiesForDate, getDayStatus, markReportViewed } from "@/lib/data";
import {
  todayIST,
  addDaysIST,
  clampToOwnTestDate,
  minutesSinceMidnightIST,
  REPORT_UNLOCK_MINUTES_IST,
} from "@/lib/date";
import { computeTargets } from "@/lib/targets";
import { computeDailyReport } from "@/lib/report";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { Card } from "@/components/ui/Card";
import { ReportView } from "@/components/ReportView";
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

  const date = clampToOwnTestDate(tester.startDate, rawDate);
  const isToday = date === todayIST();

  let unlocked = !isToday;
  if (isToday) {
    const dayStatus = await getDayStatus(tester.id, date);
    const isAdmin = await isAdminSession();
    unlocked =
      minutesSinceMidnightIST() >= REPORT_UNLOCK_MINUTES_IST ||
      Boolean(dayStatus?.finishedEarly) ||
      (isAdmin && testAfter2130 === "1");
  }

  if (!unlocked) {
    return (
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
    );
  }

  const [mealRows, activityRows, yesterdayActivities, dayStatus] = await Promise.all([
    listMealsForDate(tester.id, date),
    listActivitiesForDate(tester.id, date),
    listActivitiesForDate(tester.id, addDaysIST(date, -1)),
    getDayStatus(tester.id, date),
  ]);

  await markReportViewed(tester.id, date);

  const targets = computeTargets(tester.sex, tester.goal);
  const report = computeDailyReport({
    date,
    meals: mealRows,
    burnedKcal: activityRows.reduce((sum, a) => sum + a.kcalBurned, 0),
    waterMl: dayStatus?.waterMl ?? 0,
    targets,
    hasActivityToday: activityRows.length > 0,
    hasActivityYesterday: yesterdayActivities.length > 0,
  });

  return (
    <Screen>
      <div className="pt-2">
        <Label>Report · {date}</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">Your day</h1>
      </div>
      <ReportView report={report} testerFirstName={tester.firstName} />
      <Link href="/today" className="text-[15px] text-green font-semibold underline self-start">
        Back to Today
      </Link>
    </Screen>
  );
}
