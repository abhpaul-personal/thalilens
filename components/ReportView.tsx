import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { Bar } from "@/components/ui/Bar";
import type { DailyReport } from "@/lib/report";
import { REPORT_FOOTER_LINE, DEMO_FOOTER_LINE } from "@/lib/report";
import { ShareButton } from "@/components/ShareButton";

export function ReportView({
  report,
  testerFirstName,
  showShare = true,
}: {
  report: DailyReport;
  testerFirstName: string;
  showShare?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <Label className="mb-1">Eaten</Label>
        <p className="text-[34px] font-bold text-green leading-none">
          about {report.eatenKcalBest} kcal
        </p>
        <p className="text-[13px] text-ink-2 mb-3">
          range {report.eatenKcalRange[0]} to {report.eatenKcalRange[1]} kcal
        </p>
        <div className="flex justify-between text-[15px] text-ink-2">
          <span>Right for you</span>
          <span className="font-semibold text-ink">about {report.targetKcal} kcal</span>
        </div>
        <div className="flex justify-between text-[15px] text-ink-2">
          <span>Burned in activity</span>
          <span className="font-semibold text-ink">about {report.burnedKcal} kcal</span>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-3">
          <div>
            <div className="flex justify-between text-[15px] mb-1">
              <span>Protein</span>
              <span>{report.protein.value} of {report.protein.target} g</span>
            </div>
            <Bar fraction={report.protein.target > 0 ? report.protein.value / report.protein.target : 0} />
          </div>
          <div>
            <div className="flex justify-between text-[15px] mb-1">
              <span>Fibre</span>
              <span>{report.fibre.value} of {report.fibre.target} g</span>
            </div>
            <Bar fraction={report.fibre.target > 0 ? report.fibre.value / report.fibre.target : 0} />
          </div>
          <div>
            <div className="flex justify-between text-[15px] mb-1">
              <span>Water</span>
              <span>{report.water.value} of {report.water.target} ml</span>
            </div>
            <Bar
              fraction={report.water.target > 0 ? report.water.value / report.water.target : 0}
              colorClassName="bg-water"
            />
          </div>
        </div>
      </Card>

      <Card>
        <Label className="mb-2">Meals logged today</Label>
        <ul className="flex flex-col gap-1">
          {report.mealsBySlot.map((s) => (
            <li key={s.slug} className="flex justify-between text-[15px]">
              <span>{s.label}</span>
              <span className="text-ink-2">
                {s.count === 0
                  ? "not logged"
                  : `${s.count} logged${s.entryTypes.includes("described") ? " (some described)" : ""}${
                      s.isLate ? " · late" : ""
                    }`}
              </span>
            </li>
          ))}
        </ul>
        {report.skippedMeals.length > 0 && (
          <>
            <Label className="mt-3 mb-2">Skipped</Label>
            <ul className="flex flex-col gap-1">
              {report.skippedMeals.map((s) => (
                <li key={s.slug} className="flex justify-between text-[15px]">
                  <span>{s.label}</span>
                  <span className="text-ink-2">{s.reason}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card className="bg-green-tint border-none">
        <Label className="mb-2">For tomorrow</Label>
        <ul className="flex flex-col gap-2">
          {report.tips.map((tip, i) => (
            <li key={i} className="text-[15px]">
              {tip}
            </li>
          ))}
        </ul>
      </Card>

      {showShare && <ShareButton testerFirstName={testerFirstName} report={report} />}

      <p className="text-[12px] text-ink-2 text-center leading-snug">
        {REPORT_FOOTER_LINE}
        <br />
        {DEMO_FOOTER_LINE}
      </p>
    </div>
  );
}
