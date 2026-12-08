import Link from "next/link";
import { listTesters, listPendingDataDeletionRequests, getTesterById } from "@/lib/data";

export const dynamic = "force-dynamic";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { TesterLinkCell } from "@/components/admin/TesterLinkCell";
import { TesterDangerActions } from "@/components/admin/TesterDangerActions";
import { TesterStartDateCell } from "@/components/admin/TesterStartDateCell";
import { SeedDemoTestersButton } from "@/components/admin/SeedDemoTestersButton";
import { IncludeInResultsToggle } from "@/components/admin/IncludeInResultsToggle";
import { AcknowledgeDeletionButton } from "@/components/admin/AcknowledgeDeletionButton";
import { createTesterAction } from "./actions";

export default async function AdminPage() {
  const testers = await listTesters();
  const pendingDeletions = await listPendingDataDeletionRequests();
  const pendingDeletionTesters = await Promise.all(
    pendingDeletions.map(async (r) => ({ ...r, tester: await getTesterById(r.testerId) }))
  );

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Testers</h1>
          </div>
          <div className="flex flex-wrap gap-4 justify-end">
            <Link href="/admin/board" className="text-[13px] text-green font-semibold underline">
              Board
            </Link>
            <Link href="/admin/reports" className="text-[13px] text-green font-semibold underline">
              Reports
            </Link>
            <Link href="/admin/dinner-checks" className="text-[13px] text-green font-semibold underline">
              Dinner checks
            </Link>
            <Link href="/admin/deposits" className="text-[13px] text-green font-semibold underline">
              Deposits
            </Link>
            <Link href="/admin/results" className="text-[13px] text-green font-semibold underline">
              Results
            </Link>
            <Link href="/admin/signups" className="text-[13px] text-green font-semibold underline">
              Sign-ups
            </Link>
          </div>
        </div>

        {pendingDeletionTesters.length > 0 && (
          <Card className="bg-amber-tint border-none">
            <h2 className="text-[17px] font-semibold mb-2">Data deletion requests</h2>
            <ul className="flex flex-col gap-2">
              {pendingDeletionTesters.map(({ testerId, tester }) => (
                <li key={testerId} className="flex items-center justify-between gap-3">
                  <span className="text-[15px]">
                    {tester ? `${tester.code} — ${tester.firstName}` : testerId}
                  </span>
                  <div className="flex items-center gap-2">
                    {tester && (
                      <Link
                        href={`/admin/testers/${tester.code}`}
                        className="text-[13px] text-green font-semibold underline"
                      >
                        View
                      </Link>
                    )}
                    <AcknowledgeDeletionButton testerId={testerId} />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Card>
          <h2 className="text-[17px] font-semibold mb-3">Add a tester</h2>
          <form action={createTesterAction} className="flex flex-wrap gap-3 items-end">
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">Code</label>
              <input
                name="code"
                placeholder="T07"
                required
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] w-28"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">First name</label>
              <input
                name="firstName"
                required
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">Age band (optional)</label>
              <input
                name="ageBand"
                placeholder="40 to 50"
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px] w-32"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">Start date (optional)</label>
              <input
                type="date"
                name="startDate"
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
              />
            </div>
            <PrimaryButton className="w-auto px-6 min-h-[44px] py-2.5">
              Create
            </PrimaryButton>
          </form>
        </Card>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Testing aid</h2>
          <SeedDemoTestersButton />
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-[15px] min-w-[720px]">
            <thead>
              <tr className="text-left text-[13px] text-label uppercase tracking-wide border-b border-line">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Start date</th>
                <th className="px-4 py-3">Results</th>
                <th className="px-4 py-3">Link</th>
                <th className="px-4 py-3">Detail</th>
                <th className="px-4 py-3">Manage</th>
              </tr>
            </thead>
            <tbody>
              {testers.map((t) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 font-semibold">{t.code}</td>
                  <td className="px-4 py-3">{t.firstName}</td>
                  <td className="px-4 py-3 text-ink-2">{t.status}</td>
                  <td className="px-4 py-3">
                    <TesterStartDateCell testerId={t.id} initialStartDate={t.startDate} />
                  </td>
                  <td className="px-4 py-3">
                    <IncludeInResultsToggle testerId={t.id} initialInclude={t.includeInResults} />
                  </td>
                  <td className="px-4 py-3">
                    <TesterLinkCell testerId={t.id} initialToken={t.token} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/testers/${t.code}`}
                      className="text-[13px] text-green font-semibold underline"
                    >
                      Detail
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <TesterDangerActions
                      testerId={t.id}
                      code={t.code}
                      firstName={t.firstName}
                      status={t.status}
                    />
                  </td>
                </tr>
              ))}
              {testers.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-ink-2">
                    No testers yet.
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
