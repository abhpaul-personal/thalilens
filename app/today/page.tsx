import { redirect } from "next/navigation";
import { getTesterToken, isAdminSession } from "@/lib/auth";
import {
  getTesterByToken,
  listMealsForDate,
  getDayStatus,
  listActivitiesForDate,
  getDinnerCheckForDate,
  recordDepositOffered,
  getSurveyResponse,
  hasLoggedEvent,
  logEvent,
  clearLoggedEvent,
  getSignupForTester,
  listSkippedMealsForDate,
} from "@/lib/data";
import {
  todayIST,
  dayOfTestFor,
  isBeforeStartFor,
  minutesSinceMidnightIST,
  DINNER_CHECK_FALLBACK_MINUTES_IST,
  dinnerCheckDatesFor,
  foundingOfferDateFor,
  surveyDateFor,
  yesterdayIST,
  lateWindowOpenNow,
  reportUnlockMinutesIST,
} from "@/lib/date";
import { formatLongDate } from "@/lib/format";
import { SLOTS, usualSlotsOrDefault, suggestedSlotNow } from "@/lib/slots";
import { computeTargets } from "@/lib/targets";
import { getWeekCalendarData } from "@/lib/week";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { MealSlotCard } from "@/components/MealSlotCard";
import { WeekCalendar } from "@/components/WeekCalendar";
import { TesterNavShell } from "@/components/nav/TesterNavBar";
import { WaterCard } from "@/components/WaterCard";
import { ActivityCard } from "@/components/ActivityCard";
import { FinishDayButton } from "@/components/FinishDayButton";
import { HomeScreenTipCard } from "@/components/HomeScreenTipCard";
import { MissingContactInfoCard } from "@/components/MissingContactInfoCard";
import { DinnerCheckCard } from "@/components/DinnerCheckCard";
import { FoundingOfferCard } from "@/components/FoundingOfferCard";
import { SurveyCard } from "@/components/SurveyCard";
import { FastingDayButton } from "@/components/FastingDayButton";
import { upiPaymentLink, upiId } from "@/lib/upi";
import Link from "next/link";

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ previewDay?: string; resetTip?: string; view?: string; showAll?: string }>;
}) {
  const { previewDay: rawPreviewDay, resetTip, view, showAll } = await searchParams;

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const today = todayIST();
  const isAdmin = await isAdminSession();

  // Admin-only retest aid for the home-screen tip, same mechanism as the
  // other admin-only query params below: ignored unless an admin session
  // cookie is present, so testers can never trigger this themselves.
  if (isAdmin && resetTip === "1") {
    await clearLoggedEvent(tester.id, "home_screen_tip_shown");
  }

  const day = dayOfTestFor(tester.startDate, today);
  const beforeStart = isBeforeStartFor(tester.startDate, today);
  const dayStatus = await getDayStatus(tester.id, today);
  const todaysActivities = await listActivitiesForDate(tester.id, today);
  const targets = tester.targets as Record<string, number> | null;
  const weekData = await getWeekCalendarData(tester);
  const reportTargets =
    (tester.targets as { calories: number; protein_g: number } | null) ?? computeTargets(tester.sex, tester.goal);
  const todayReportUnlocked =
    minutesSinceMidnightIST() >= reportUnlockMinutesIST() || Boolean(dayStatus?.finishedEarly);

  // Yesterday window (late logging, SPEC.md): the switch only ever shows
  // when it's still possible to act on yesterday, and only the meal-slot
  // section below reacts to it — water, activity and the set-day cards
  // stay bound to the real "today".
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
  const weekBadge = todayReportUnlocked && !dayStatus?.reportViewedAt;

  // A9 bug fix: testers who signed up via /join before WhatsApp number and
  // age band were collected (or skipped a field that's now required) get
  // asked for just those two on Today until both are filled in. Testers
  // created directly by the admin (A1) never have a signups row at all, so
  // this never shows for them.
  const signup = await getSignupForTester(tester.id);
  const needsWhatsapp = Boolean(signup) && !signup?.whatsappNumber;
  const needsAgeBand = Boolean(signup) && !tester.ageBand;

  // Add-to-home-screen tip (SPEC.md section 1): shown once, on the
  // tester's first /today visit after setup (this page redirects to
  // /setup above until tester.goal is set, so reaching here already means
  // setup is done). Marking it shown as soon as we decide to show it, not
  // only on dismiss, is what makes "shown once" hold even if the tester
  // never taps the dismiss button.
  const showHomeScreenTip = !(await hasLoggedEvent(tester.id, "home_screen_tip_shown"));
  if (showHomeScreenTip) {
    await logEvent(tester.id, "home_screen_tip_shown");
  }

  // Admin-only preview of T8's set-day cards (SPEC.md B5 item 5), same
  // mechanism as the refill and report testing aids: ignored unless an
  // admin session cookie is present, so testers can never force this.
  const previewDay = isAdmin && rawPreviewDay ? Number(rawPreviewDay) : null;

  let showDinnerCheck = false;
  let showFoundingOffer = false;
  let showSurvey = false;
  let foundingOfferStatus: "offered" | "claimed" | "declined" | "confirmed" | "refund_requested" | "refunded" =
    "offered";
  let surveyAlreadySubmitted = false;

  if (tester.startDate) {
    const [dinner3, dinner6] = dinnerCheckDatesFor(tester.startDate);
    const offerDate = foundingOfferDateFor(tester.startDate);
    const surveyDate = surveyDateFor(tester.startDate);

    const isDinnerCheckDay = previewDay !== null ? previewDay === 3 || previewDay === 6 : today === dinner3 || today === dinner6;
    const isFoundingOfferDay = previewDay !== null ? previewDay === 6 : today === offerDate;
    const isSurveyDay = previewDay !== null ? previewDay === 8 : today >= surveyDate;

    if (isDinnerCheckDay) {
      const dinnerLogged = todaysMeals.some((m) => m.slot === "dinner");
      const afterNine = minutesSinceMidnightIST() >= DINNER_CHECK_FALLBACK_MINUTES_IST;
      const existingCheck = previewDay === null ? await getDinnerCheckForDate(tester.id, today) : null;
      showDinnerCheck = (previewDay !== null || dinnerLogged || afterNine) && !existingCheck;
    }

    if (isFoundingOfferDay) {
      const deposit = previewDay !== null ? null : await recordDepositOffered(tester.id);
      foundingOfferStatus = (deposit?.status as typeof foundingOfferStatus) ?? "offered";
      showFoundingOffer = true;
    }

    if (isSurveyDay) {
      const existingSurvey = previewDay === null ? await getSurveyResponse(tester.id) : null;
      surveyAlreadySubmitted = Boolean(existingSurvey);
      showSurvey = true;
    }
  }

  return (
    <TesterNavShell active="today" snapHref={`/log/${suggestedSlot}?suggested=1`} weekBadge={weekBadge}>
    <Screen>
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-[15px] text-ink-2">{formatLongDate(today)}</p>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Today</h1>
        </div>
        <div className="flex flex-col items-end gap-1">
          <AlphaBadge />
          {!beforeStart && (
            <span className="text-[13px] text-ink-2">Day {day} of 7</span>
          )}
        </div>
      </div>

      {weekData && (
        <WeekCalendar
          tiles={weekData.tiles}
          practiceTiles={weekData.practiceTiles}
          dayLabel={weekData.dayLabel}
          dateRangeLabel={weekData.dateRangeLabel}
          title={weekData.title}
          targets={reportTargets}
          todayReportUnlocked={todayReportUnlocked}
          showWeekSummaryLink={weekData.showWeekSummaryLink}
        />
      )}

      {(needsWhatsapp || needsAgeBand) && (
        <MissingContactInfoCard needsWhatsapp={needsWhatsapp} needsAgeBand={needsAgeBand} />
      )}

      {showHomeScreenTip && <HomeScreenTipCard />}

      {beforeStart && (
        <Card className="bg-amber-tint border-none">
          <p className="text-[15px] text-ink">
            Your 7 days start on {tester.startDate ? formatLongDate(tester.startDate) : "your start date"}.
            You can try a photo now to get used to it.
          </p>
        </Card>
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

      {showDinnerCheck && <DinnerCheckCard />}

      {showFoundingOffer && (
        <FoundingOfferCard upiLink={upiPaymentLink()} upiIdText={upiId()} status={foundingOfferStatus} />
      )}

      {showSurvey && <SurveyCard alreadySubmitted={surveyAlreadySubmitted} />}

      <Card>
        <div className="flex items-center justify-between mb-1">
          <Label>Report</Label>
          <FinishDayButton />
        </div>
        <p className="text-[15px] text-ink-2 mb-2">Your report is ready at 9:30 PM.</p>
        <Link href="/report" className="text-[15px] text-green font-semibold underline">
          View report
        </Link>
      </Card>
    </Screen>
    </TesterNavShell>
  );
}
