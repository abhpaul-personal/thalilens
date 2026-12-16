import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import {
  getTesterByToken,
  listMealsForDate,
  getDayStatus,
  listActivitiesForDate,
  listSkippedMealsForDate,
  hasLoggedEvent,
  logEvent,
} from "@/lib/data";
import { todayIST, minutesSinceMidnightIST, yesterdayIST, lateWindowOpenNow } from "@/lib/date";
import { formatLongDate } from "@/lib/format";
import { SLOTS, usualSlotsOrDefault, suggestedSlotNow } from "@/lib/slots";
import { computeTargets } from "@/lib/targets";
import { getWeekCalendarData } from "@/lib/week";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { DemoBadge } from "@/components/ui/DemoBadge";
import { DemoNoticeCard } from "@/components/DemoNoticeCard";
import { TourOfferCard } from "@/components/TourOfferCard";
import { MealSlotCard } from "@/components/MealSlotCard";
import { WeekCalendar } from "@/components/WeekCalendar";
import { TesterNavShell } from "@/components/nav/TesterNavBar";
import { WaterCard } from "@/components/WaterCard";
import { ActivityCard } from "@/components/ActivityCard";
import { FastingDayButton } from "@/components/FastingDayButton";
import Link from "next/link";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; showAll?: string; offerTour?: string }>;
}) {
  const { view, showAll, offerTour } = await searchParams;

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const today = todayIST();
  const showDemoNotice = !(await hasLoggedEvent(tester.id, "demo_notice_shown"));
  if (showDemoNotice) {
    await logEvent(tester.id, "demo_notice_shown");
  }
  const showTourOffer = offerTour === "1" && !(await hasLoggedEvent(tester.id, "tour_offered"));
  if (showTourOffer) {
    await logEvent(tester.id, "tour_offered");
  }
  const dayStatus = await getDayStatus(tester.id, today);
  const todaysActivities = await listActivitiesForDate(tester.id, today);
  const targets = tester.targets as Record<string, number> | null;
  const weekData = await getWeekCalendarData(tester);
  const reportTargets =
    (tester.targets as { calories: number; protein_g: number } | null) ?? computeTargets(tester.sex, tester.goal);

  // Yesterday window (late logging, SPEC.md): the switch only ever shows
  // when it's still possible to act on yesterday, and only the meal-slot
  // section below reacts to it — water and activity stay bound to today.
  const yesterdayWindowOpen = lateWindowOpenNow();
  const viewDate = view === "yesterday" && yesterdayWindowOpen ? yesterdayIST(today) : today;
  const todaysMeals = await listMealsForDate(tester.id, today);
  const meals = viewDate === today ? todaysMeals : await listMealsForDate(tester.id, viewDate);
  const skippedRows = await listSkippedMealsForDate(tester.id, viewDate);
  const skippedBySlot = new Map(skippedRows.map((s) => [s.slot, s.reason]));
  const todaysSkipped = viewDate === today ? skippedRows : await listSkippedMealsForDate(tester.id, today);
  const viewDayStatus = viewDate === today ? dayStatus : await getDayStatus(tester.id, viewDate);
  const usualSlugs = usualSlotsOrDefault(tester.usualSlots);
  const showAllMeals = showAll === "1" || usualSlugs.length === SLOTS.length;
  const visibleSlots = showAllMeals ? SLOTS : SLOTS.filter((s) => usualSlugs.includes(s.slug));
  const hiddenCount = SLOTS.length - visibleSlots.length;

  const suggestedSlot = suggestedSlotNow({
    minutesSinceMidnight: minutesSinceMidnightIST(),
    usualSlugs,
    skippedSlugsToday: todaysSkipped.map((s) => s.slot),
  });
  const weekBadge = !dayStatus?.reportViewedAt;

  return (
    <TesterNavShell active="today" snapHref={`/log/${suggestedSlot}?suggested=1`} weekBadge={weekBadge}>
    <Screen>
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-[15px] text-ink-2">{formatLongDate(today)}</p>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Today</h1>
        </div>
        <DemoBadge />
      </div>

      {showDemoNotice && <DemoNoticeCard />}
      {showTourOffer && <TourOfferCard />}

      {weekData && (
        <WeekCalendar
          tiles={weekData.tiles}
          dayLabel={weekData.dayLabel}
          dateRangeLabel={weekData.dateRangeLabel}
          title={weekData.title}
          targets={reportTargets}
        />
      )}

      <div className="flex items-center justify-between">
        {yesterdayWindowOpen ? (
          <div className="flex gap-2">
            <Link
              href="/today"
              className={`text-[13px] font-semibold px-3 py-1 rounded-full ${
                viewDate === today ? "bg-green text-white" : "text-green underline"
              }`}
            >
              Today
            </Link>
            <Link
              href="/today?view=yesterday"
              className={`text-[13px] font-semibold px-3 py-1 rounded-full ${
                viewDate !== today ? "bg-green text-white" : "text-green underline"
              }`}
            >
              Yesterday
            </Link>
          </div>
        ) : (
          <span />
        )}
        {viewDate === today && <FastingDayButton isFasting={Boolean(viewDayStatus?.isFasting)} />}
      </div>

      <div className="flex flex-col gap-3">
        {visibleSlots.map((slot) => (
          <MealSlotCard
            key={slot.slug}
            slotLabel={slot.label}
            slotSlug={slot.slug}
            date={viewDate}
            meals={meals.filter((m) => m.slot === slot.slug)}
            skippedReason={skippedBySlot.get(slot.slug) ?? null}
          />
        ))}
        {hiddenCount > 0 && !showAllMeals && (
          <Link
            href={`/today${viewDate !== today ? "?view=yesterday&" : "?"}showAll=1`}
            className="text-[13px] text-green font-semibold underline self-start"
          >
            Show all meals
          </Link>
        )}
      </div>

      <WaterCard
        initialWaterMl={dayStatus?.waterMl ?? 0}
        targetWaterMl={targets?.water_ml ?? 2000}
      />

      <ActivityCard
        initialActivities={todaysActivities.map((a) => ({
          id: a.id,
          type: a.type,
          minutes: a.minutes,
          intensity: a.intensity,
          kcalBurned: a.kcalBurned,
          isRough: a.isRough,
        }))}
      />

      <Card>
        <Label className="mb-1">Report</Label>
        <Link href="/report" className="text-[15px] text-green font-semibold underline">
          View report
        </Link>
      </Card>
    </Screen>
    </TesterNavShell>
  );
}
