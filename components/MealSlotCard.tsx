import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";

type SlotMeal = { id: string; kcalLow: number; kcalHigh: number };

export function MealSlotCard({
  slotLabel,
  slotSlug,
  meals,
}: {
  slotLabel: string;
  slotSlug: string;
  meals: SlotMeal[];
}) {
  if (meals.length === 0) {
    return (
      <Card className="flex items-center justify-between">
        <Label>{slotLabel}</Label>
        <Link
          href={`/log/${slotSlug}`}
          className="rounded-full bg-green-tint text-green font-semibold text-[15px] px-4 py-2"
        >
          + Snap
        </Link>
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
          </p>
        </Link>
        <Link
          href={`/log/${slotSlug}`}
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
          href={`/log/${slotSlug}`}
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
            Entry {i + 1}: {meal.kcalLow} to {meal.kcalHigh} kcal
          </Link>
        ))}
      </div>
    </Card>
  );
}
