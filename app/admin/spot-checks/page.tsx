import Link from "next/link";
import { listAllSpotChecks } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";

export const dynamic = "force-dynamic";

export default async function AdminSpotChecksPage() {
  const rows = await listAllSpotChecks();

  const insideCount = rows.filter(
    (r) => r.spotCheck.referenceKcal >= r.meal.kcalLow && r.spotCheck.referenceKcal <= r.meal.kcalHigh
  ).length;
  const pct = rows.length > 0 ? Math.round((insideCount / rows.length) * 100) : 0;

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Spot checks</h1>
          </div>
          <Link href="/admin" className="text-[13px] text-green font-semibold underline">
            Testers
          </Link>
        </div>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Accuracy summary</h2>
          <p className="text-[34px] font-bold text-green">{pct}%</p>
          <p className="text-[14px] text-ink-2">{insideCount} of {rows.length} reference figures inside the estimated range.</p>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[14px] whitespace-nowrap">
              <thead>
                <tr className="text-left text-[12px] text-label uppercase tracking-wide border-b border-line">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tester</th>
                  <th className="px-4 py-3">Slot</th>
                  <th className="px-4 py-3">Reference kcal</th>
                  <th className="px-4 py-3">Estimated range</th>
                  <th className="px-4 py-3">Inside range</th>
                  <th className="px-4 py-3">Source</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ spotCheck, meal, tester }) => {
                  const inside = spotCheck.referenceKcal >= meal.kcalLow && spotCheck.referenceKcal <= meal.kcalHigh;
                  return (
                    <tr key={spotCheck.id} className="border-b border-line last:border-0">
                      <td className="px-4 py-3 text-ink-2">{meal.date}</td>
                      <td className="px-4 py-3 font-semibold">
                        <Link href={`/admin/testers/${tester.code}`} className="underline">
                          {tester.code} — {tester.firstName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-ink-2">{meal.slot}</td>
                      <td className="px-4 py-3">{spotCheck.referenceKcal}</td>
                      <td className="px-4 py-3 text-ink-2">{meal.kcalLow} to {meal.kcalHigh}</td>
                      <td className={`px-4 py-3 font-semibold ${inside ? "text-green" : "text-alert"}`}>
                        {inside ? "Yes" : "No"}
                      </td>
                      <td className="px-4 py-3 text-ink-2">{spotCheck.source}</td>
                    </tr>
                  );
                })}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-ink-2">
                      No spot checks yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </main>
  );
}
