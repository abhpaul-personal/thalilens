import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTesterToken, isAdminSession } from "@/lib/auth";
import { getTesterByToken, getMealById, listRefillsForMeal } from "@/lib/data";
import { slotLabel, isValidSlot } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { MealDetail } from "./MealDetail";

export default async function MealDetailPage({
  params,
}: {
  params: Promise<{ slot: string; mealId: string }>;
}) {
  const { slot, mealId } = await params;
  if (!isValidSlot(slot)) notFound();

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  const meal = await getMealById(mealId);
  if (!meal || meal.testerId !== tester.id || meal.slot !== slot) notFound();

  const refillRows = await listRefillsForMeal(mealId);
  const isAdmin = await isAdminSession();

  return (
    <Screen>
      <Link href="/today" className="flex items-center gap-1 text-[13px] text-ink-2">
        <ArrowLeft size={16} />
        Back
      </Link>
      <div className="flex flex-col gap-1">
        <Label>{slotLabel(slot)}</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          Meal details
        </h1>
      </div>
      <MealDetail
        meal={{
          id: meal.id,
          slot: meal.slot,
          items: meal.items,
          kcalLow: meal.kcalLow,
          kcalHigh: meal.kcalHigh,
          kcalBest: meal.kcalBest,
          proteinLow: meal.proteinLow,
          proteinHigh: meal.proteinHigh,
          carbsLow: meal.carbsLow,
          carbsHigh: meal.carbsHigh,
          fibreLow: meal.fibreLow,
          fibreHigh: meal.fibreHigh,
          confidence: meal.confidence,
          confidenceReasons: meal.confidenceReasons as string[] | null,
          question: (meal.question as { text: string } | null) ?? null,
          answer: meal.answer,
          breakdown: meal.breakdown,
          openedAt: meal.openedAt.toISOString(),
          closedAt: meal.closedAt ? meal.closedAt.toISOString() : null,
        }}
        refills={refillRows.map((r) => ({
          id: r.id,
          text: r.text,
          kcalLowBefore: r.kcalLowBefore,
          kcalHighBefore: r.kcalHighBefore,
          kcalLowAfter: r.kcalLowAfter,
          kcalHighAfter: r.kcalHighAfter,
          isLate: r.isLate,
          createdAt: r.createdAt.toISOString(),
        }))}
        isAdmin={isAdmin}
      />
    </Screen>
  );
}
