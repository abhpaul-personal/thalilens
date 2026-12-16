import { Card } from "@/components/ui/Card";

// Part 4.5: shown once, on the first /today visit after setup.
export function DemoNoticeCard() {
  return (
    <Card className="bg-amber-tint border-none">
      <p className="text-[14px] text-ink">
        Demo account. Data deleted after 7 days. Photos never stored. Not medical advice.
      </p>
    </Card>
  );
}
