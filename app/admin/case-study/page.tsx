import { buildCaseStudyMarkdown, buildTesterSummaryForCaseStudy } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { CopyTextButton } from "@/components/CopyTextButton";
import { PauseAllTestersButton } from "@/components/admin/PauseAllTestersButton";

export const dynamic = "force-dynamic";

function guessKind(code: string): string {
  if (code.startsWith("DEMO-")) return "test account (demo pivot)";
  if (/^T0\d/.test(code)) return "founder internal test code";
  if (/^J0\d/.test(code)) return "possible real tester";
  return "unclassified";
}

// Part 1 of the portfolio-demo pivot. This sandbox can't reach the
// production database directly, so this page is how the real aggregate
// case-study numbers get out: open it here (already signed in), copy the
// output, and paste it back so it can be saved into docs/CASE_STUDY_DATA.md.
export default async function CaseStudyPage() {
  const markdown = await buildCaseStudyMarkdown();
  const testerSummary = await buildTesterSummaryForCaseStudy();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div>
          <Label>Admin</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Close the test</h1>
        </div>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">1. Pause all testers</h2>
          <p className="text-[14px] text-ink-2 mb-3">Stops the alpha test. Safe to click more than once.</p>
          <PauseAllTestersButton />
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[17px] font-semibold">Every tester row (confirm before filtering)</h2>
            <CopyTextButton
              text={
                "| Code | Created | Start date | Source | Meals | Looks like |\n|---|---|---|---|---|---|\n" +
                testerSummary
                  .map(
                    (t) =>
                      `| ${t.code} | ${t.createdAt} | ${t.startDate ?? "—"} | ${t.src ?? "—"} | ${t.mealCount} | ${guessKind(t.code)} |`
                  )
                  .join("\n")
              }
              label="Copy table"
            />
          </div>
          <p className="text-[14px] text-ink-2 mb-3">
            Nothing here is deleted. "Looks like" is a guess from the code's prefix only — confirm which rows actually count before the case study export below gets its filter.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[600px]">
              <thead>
                <tr className="text-left text-[12px] text-label uppercase tracking-wide border-b border-line">
                  <th className="px-2 py-2">Code</th>
                  <th className="px-2 py-2">Created</th>
                  <th className="px-2 py-2">Start date</th>
                  <th className="px-2 py-2">Source</th>
                  <th className="px-2 py-2">Meals</th>
                  <th className="px-2 py-2">Looks like</th>
                </tr>
              </thead>
              <tbody>
                {testerSummary.map((t) => (
                  <tr key={t.code} className="border-b border-line last:border-0">
                    <td className="px-2 py-2 font-semibold">{t.code}</td>
                    <td className="px-2 py-2">{t.createdAt}</td>
                    <td className="px-2 py-2">{t.startDate ?? "—"}</td>
                    <td className="px-2 py-2">{t.src ?? "—"}</td>
                    <td className="px-2 py-2">{t.mealCount}</td>
                    <td className="px-2 py-2 text-ink-2">{guessKind(t.code)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[17px] font-semibold">2. Case study data</h2>
            <CopyTextButton text={markdown} label="Copy Markdown" />
          </div>
          <p className="text-[14px] text-ink-2 mb-3">
            Copy this and paste it back in chat — it gets saved into docs/CASE_STUDY_DATA.md verbatim.
          </p>
          <pre className="whitespace-pre-wrap text-[12px] bg-card border border-line rounded-[12px] p-4 overflow-x-auto">
            {markdown}
          </pre>
        </Card>
      </div>
    </main>
  );
}
