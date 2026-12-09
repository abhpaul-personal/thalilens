import { SLOTS, slotLabel, usualSlotsOrDefault } from "@/lib/slots";
import { addDaysIST, todayIST, toIstDateString, dayOfTestFor } from "@/lib/date";
import { formatDateRange } from "@/lib/format";
import { listMealsForDateRange, listSkippedMealsForDateRange, listDayStatusRangeForTester } from "@/lib/data";

export type DotState = "logged" | "logged-late" | "skipped" | "missed" | "not-yet";

export type WeekTile = {
  date: string;
  weekday: string;
  dayOfMonth: number;
  isToday: boolean;
  isFuture: boolean;
  isPractice: boolean;
  isFasting: boolean;
  headline: "fast" | "today" | "future" | "kcal";
  kcal: number;
  protein: number;
  dots: { slug: string; label: string; state: DotState }[];
  summaryLine: string;
};

type WeekMealInput = { date: string; slot: string; isLate: boolean; kcalBest: number; proteinMid: number };
type WeekSkipInput = { date: string; slot: string; reason: string };
type WeekDayStatusInput = { date: string; isFasting: boolean };

function round50(n: number): number {
  return Math.round(n / 50) * 50;
}

export function buildWeekTiles(params: {
  fromDate: string;
  toDate: string;
  today: string;
  usualSlugs: string[];
  isPractice: boolean;
  meals: WeekMealInput[];
  skipped: WeekSkipInput[];
  dayStatusRows: WeekDayStatusInput[];
}): WeekTile[] {
  const { fromDate, toDate, today, usualSlugs, isPractice, meals, skipped, dayStatusRows } = params;
  const tiles: WeekTile[] = [];
  const usualSlots = SLOTS.filter((s) => usualSlugs.includes(s.slug));

  for (let date = fromDate; date <= toDate; date = addDaysIST(date, 1)) {
    const isFuture = date > today;
    const isToday = date === today;
    const dayMeals = meals.filter((m) => m.date === date);
    const daySkips = skipped.filter((s) => s.date === date);
    const isFasting = dayStatusRows.some((d) => d.date === date && d.isFasting);

    const kcal = round50(dayMeals.reduce((sum, m) => sum + m.kcalBest, 0));
    const protein = Math.round(dayMeals.reduce((sum, m) => sum + m.proteinMid, 0));

    const dots = usualSlots.map((slot) => {
      const slotMeals = dayMeals.filter((m) => m.slot === slot.slug);
      const slotSkip = daySkips.find((s) => s.slot === slot.slug);
      let state: DotState;
      if (isFuture) state = "not-yet";
      else if (slotMeals.length > 0) state = slotMeals.some((m) => m.isLate) ? "logged-late" : "logged";
      else if (slotSkip) state = "skipped";
      else if (isToday) state = "not-yet";
      else state = "missed";
      return { slug: slot.slug, label: slot.label, state };
    });

    let headline: WeekTile["headline"];
    if (isFuture) headline = "future";
    else if (isFasting) headline = "fast";
    else if (isToday) headline = "today";
    else headline = "kcal";

    let summaryLine: string;
    const lateDot = dots.find((d) => d.state === "logged-late");
    const skippedDot = dots.find((d) => d.state === "skipped");
    const missedDot = dots.find((d) => d.state === "missed");
    if (isFuture) summaryLine = "Not here yet.";
    else if (isFasting) summaryLine = "Fasting day noted.";
    else if (lateDot) summaryLine = `${lateDot.label} added late.`;
    else if (skippedDot) summaryLine = `${slotLabel(skippedDot.slug)} skipped — ${skipped.find((s) => s.date === date && s.slot === skippedDot.slug)?.reason ?? ""}`.trim();
    else if (missedDot) summaryLine = `${missedDot.label} missed.`;
    else if (dots.length > 0) summaryLine = "All meals logged.";
    else summaryLine = "";

    tiles.push({
      date,
      weekday: WEEKDAY_ABBR[new Date(date + "T00:00:00Z").getUTCDay()],
      dayOfMonth: new Date(date + "T00:00:00Z").getUTCDate(),
      isToday,
      isFuture,
      isPractice,
      isFasting,
      headline,
      kcal,
      protein,
      dots,
      summaryLine,
    });
  }

  return tiles;
}

const WEEKDAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type WeekCalendarData = {
  tiles: WeekTile[];
  practiceTiles: WeekTile[];
  dayLabel: string;
  dateRangeLabel: string;
  title: string;
  showWeekSummaryLink: boolean;
};

// Fetches and shapes everything the week calendar (Today, the report page,
// A7) needs for one tester — a week's worth of meals/skips/day-status in
// one trip each, rather than one query per tile.
export async function getWeekCalendarData(tester: {
  id: string;
  startDate: string | null;
  createdAt: Date;
  usualSlots: string[] | null;
}): Promise<WeekCalendarData | null> {
  if (!tester.startDate) return null;
  const today = todayIST();
  const usualSlugs = usualSlotsOrDefault(tester.usualSlots);
  const weekEnd = addDaysIST(tester.startDate, 6);

  const [meals, skipped, dayStatusRows] = await Promise.all([
    listMealsForDateRange(tester.id, tester.startDate, weekEnd),
    listSkippedMealsForDateRange(tester.id, tester.startDate, weekEnd),
    listDayStatusRangeForTester(tester.id, tester.startDate, weekEnd),
  ]);

  const mealInputs = meals.map((m) => ({
    date: m.date,
    slot: m.slot,
    isLate: m.isLate,
    kcalBest: m.kcalBest,
    proteinMid: (m.proteinLow + m.proteinHigh) / 2,
  }));

  const tiles = buildWeekTiles({
    fromDate: tester.startDate,
    toDate: weekEnd,
    today,
    usualSlugs,
    isPractice: false,
    meals: mealInputs,
    skipped,
    dayStatusRows,
  });

  const createdDate = toIstDateString(tester.createdAt);
  const practiceFrom = createdDate < tester.startDate ? createdDate : null;
  let practiceTiles: WeekTile[] = [];
  if (practiceFrom) {
    const practiceTo = addDaysIST(tester.startDate, -1);
    const [practiceMeals, practiceSkipped, practiceDayStatus] = await Promise.all([
      listMealsForDateRange(tester.id, practiceFrom, practiceTo),
      listSkippedMealsForDateRange(tester.id, practiceFrom, practiceTo),
      listDayStatusRangeForTester(tester.id, practiceFrom, practiceTo),
    ]);
    practiceTiles = buildWeekTiles({
      fromDate: practiceFrom,
      toDate: practiceTo,
      today,
      usualSlugs,
      isPractice: true,
      meals: practiceMeals.map((m) => ({
        date: m.date,
        slot: m.slot,
        isLate: m.isLate,
        kcalBest: m.kcalBest,
        proteinMid: (m.proteinLow + m.proteinHigh) / 2,
      })),
      skipped: practiceSkipped,
      dayStatusRows: practiceDayStatus,
    });
  }

  const finished = today > weekEnd;
  return {
    tiles,
    practiceTiles,
    dayLabel: `Day ${dayOfTestFor(tester.startDate, today)} of 7`,
    dateRangeLabel: formatDateRange(tester.startDate, weekEnd),
    title: finished ? "Your 7 days" : "Your week",
    showWeekSummaryLink: finished,
  };
}
