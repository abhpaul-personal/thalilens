import { buildCaseStudyMarkdown } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { CopyTextButton } from "@/components/CopyTextButton";
import { PauseAllTestersButton } from "@/components/admin/PauseAllTestersButton";

export const dynamic = "force-dynamic";

// Part 1 of the portfolio-demo pivot. This sandbox can't reach the
// production database directly, so this page is how the real aggregate
// case-study numbers get out: open it here (already signed in), copy the
// output, and paste it back so it can be saved into docs/CASE_STUDY_DATA.md.
export default async function CaseStudyPage() {
  const markdown = await buildCaseStudyMarkdown();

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
