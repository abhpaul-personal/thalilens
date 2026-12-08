import Link from "next/link";
import { listAllDinnerChecks } from "@/lib/data";
import { computeDinnerReferenceKcal } from "@/lib/dinner";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { DinnerCheckConfirmButtons } from "@/components/admin/DinnerCheckConfirmButtons";

export const dynamic = "force-dynamic";

function insideRangeSuggestion(referenceKcal: number | null, low: number | null, high: number | null): string {
  if (referenceKcal === null || low === null || high === null) return "no meal logged";
  return referenceKcal >= low && referenceKcal <= high ? "suggests inside range" : "suggests outside range";
}

export default async function AdminDinnerChecksPage() {
  const rows = await listAllDinnerChecks();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A4</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Dinner checks</h1>
          </div>
          <Link href="/admin/board" className="text-[13px] text-green font-semibold underline">
            Board
          </Link>
        </div>

        <Card className="flex flex-col gap-4">
          {rows.length === 0 && <p className="text-[15px] text-ink-2">None yet.</p>}
          {rows.map(({ check, tester, meal }) => {
            const counts = check.counts;
            const referenceKcal = computeDinnerReferenceKcal(counts);
            return (
              <div key={check.id} className="border-b border-line pb-4 last:border-0">
                <p className="text-[15px] font-semibold">
                  {tester.code} — {tester.firstName} · {check.date}
                </p>
                <p className="text-[14px] text-ink-2">
                  Tester counts: {counts.roti} roti, {counts.katoriDal} katori dal, {counts.katoriSabzi}{" "}
                  katori sabzi, {counts.katoriRice} katori rice, {counts.spoonGheeOrOil} spoon ghee/oil →
                  suggested {referenceKcal} kcal
                </p>
                {check.text && <p className="text-[14px] text-ink-2">Note: {check.text}</p>}
                <p className="text-[14px] text-ink-2">
                  Estimate: {meal ? `${meal.kcalLow}–${meal.kcalHigh} kcal (best ${meal.kcalBest})` : "no meal logged"}
                  {" — "}
                  {insideRangeSuggestion(referenceKcal, meal?.kcalLow ?? null, meal?.kcalHigh ?? null)}
                </p>
                <div className="mt-2">
                  <DinnerCheckConfirmButtons id={check.id} insideRange={check.insideRange} />
                </div>
              </div>
            );
          })}
        </Card>
      </div>
    </main>
  );
}
