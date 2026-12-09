import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { SkipMealButton } from "@/components/SkipMealButton";

type SlotMeal = { id: string; kcalLow: number; kcalHigh: number; isLate?: boolean };

export function MealSlotCard({
  slotLabel,
  slotSlug,
  date,
  meals,
  skippedReason = null,
}: {
  slotLabel: string;
  slotSlug: string;
  date: string;
  meals: SlotMeal[];
  skippedReason?: string | null;
}) {
  if (meals.length === 0 && skippedReason) {
    return (
      <Card className="flex flex-col gap-1">
        <Label>{slotLabel}</Label>
        <SkipMealButton date={date} slot={slotSlug} skippedReason={skippedReason} />
      </Card>
    );
  }

  if (meals.length === 0) {
    return (
      <Card className="flex items-center justify-between">
        <Label>{slotLabel}</Label>
        <div className="flex items-center gap-3">
          <Link
            href={`/log/${slotSlug}?date=${date}`}
            className="rounded-full bg-green-tint text-green font-semibold text-[15px] px-4 py-2"
          >
            + Snap
          </Link>
          <SkipMealButton date={date} slot={slotSlug} skippedReason={null} />
        </div>
      </Card>
    );
  }

  if (meals.length === 1) {
    const meal = meals[0];
    return (
      <Card className="flex items-center justify-between">
        <Link href={`/log/${slotSlug}/${meal.id}`} className="flex-1">
          <Label>{slotLabel}</Label>
          <p className="text-[17px] font-semibold text-green mt-1">
            {meal.kcalLow} to {meal.kcalHigh} kcal
            {meal.isLate && <span className="text-[13px] text-ink-2 font-normal"> · late</span>}
          </p>
        </Link>
        <Link
          href={`/log/${slotSlug}?date=${date}`}
          className="text-[13px] text-green font-semibold underline"
        >
          + Add
        </Link>
      </Card>
    );
  }

  const low = meals.reduce((sum, m) => sum + m.kcalLow, 0);
  const high = meals.reduce((sum, m) => sum + m.kcalHigh, 0);

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div>
          <Label>{slotLabel}</Label>
          <p className="text-[17px] font-semibold text-green mt-1">
            {low} to {high} kcal
          </p>
        </div>
        <Link
          href={`/log/${slotSlug}?date=${date}`}
          className="text-[13px] text-green font-semibold underline"
        >
          + Add
        </Link>
      </div>
      <div className="flex flex-col gap-1">
        {meals.map((meal, i) => (
          <Link
            key={meal.id}
            href={`/log/${slotSlug}/${meal.id}`}
            className="text-[14px] text-ink-2 underline"
          >
            Entry {i + 1}: {meal.kcalLow} to {meal.kcalHigh} kcal{meal.isLate ? " · late" : ""}
          </Link>
        ))}
      </div>
    </Card>
  );
}
