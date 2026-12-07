"use server";

import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, adjustWater, addActivity, markDayFinished, logEvent } from "@/lib/data";
import { todayIST } from "@/lib/date";
import { computeCaloriesBurned } from "@/lib/met";

const WATER_GLASS_ML = 250;

async function requireActiveTester() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  return tester;
}

export async function adjustWaterAction(glassDelta: number) {
  const tester = await requireActiveTester();
  const date = todayIST();
  const day = await adjustWater(tester.id, date, glassDelta * WATER_GLASS_ML);
  await logEvent(tester.id, "water_adjusted", { glassDelta, date });
  return { waterMl: day.waterMl };
}

export async function addActivityAction(params: {
  type: string;
  minutes: number;
  intensity: string;
  steps?: number | null;
}) {
  const tester = await requireActiveTester();
  const date = todayIST();
  const { kcalBurned, isRough } = computeCaloriesBurned({
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    sex: tester.sex,
    weightKg: tester.weightKg,
  });
  const activity = await addActivity({
    testerId: tester.id,
    date,
    type: params.type,
    minutes: params.minutes,
    intensity: params.intensity,
    steps: params.steps ?? null,
    kcalBurned,
    isRough,
  });
  await logEvent(tester.id, "activity_logged", { type: params.type, minutes: params.minutes });
  return { activity };
}

export async function finishDayAction() {
  const tester = await requireActiveTester();
  const date = todayIST();
  await markDayFinished(tester.id, date);
  await logEvent(tester.id, "day_finished", { date });
  return { ok: true as const };
}
