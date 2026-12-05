import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";

export function MealSlotCard({ slotLabel }: { slotLabel: string }) {
  return (
    <Card className="flex items-center justify-between">
      <Label>{slotLabel}</Label>
      <button
        type="button"
        className="rounded-full bg-green-tint text-green font-semibold text-[15px] px-4 py-2"
      >
        + Snap
      </button>
    </Card>
  );
}
