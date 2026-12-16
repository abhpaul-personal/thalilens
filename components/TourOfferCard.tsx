import Link from "next/link";
import { Card } from "@/components/ui/Card";

// Part 7: offered once, right after the two setup taps.
export function TourOfferCard() {
  return (
    <Card className="bg-green-tint border-none">
      <p className="text-[15px] font-semibold mb-3">Want a quick tour?</p>
      <div className="flex gap-3">
        <Link href="/today?tour=1" className="rounded-full bg-green text-white font-semibold text-[14px] px-4 py-2">
          Take the 60-second tour
        </Link>
        <Link href="/today" className="rounded-full border-2 border-green text-green font-semibold text-[14px] px-4 py-2">
          Explore on my own
        </Link>
      </div>
    </Card>
  );
}
