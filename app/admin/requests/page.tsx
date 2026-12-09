import Link from "next/link";
import { listPendingDataDeletionRequests, getTesterById } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { AcknowledgeDeletionButton } from "@/components/admin/AcknowledgeDeletionButton";

export const dynamic = "force-dynamic";

export default async function AdminRequestsPage() {
  const pendingDeletions = await listPendingDataDeletionRequests();
  const pendingDeletionTesters = await Promise.all(
    pendingDeletions.map(async (r) => ({ ...r, tester: await getTesterById(r.testerId) }))
  );

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Requests</h1>
          </div>
          <Link href="/admin" className="text-[13px] text-green font-semibold underline">
            Testers
          </Link>
        </div>

        <Card>
          <h2 className="text-[17px] font-semibold mb-2">Data deletion requests</h2>
          {pendingDeletionTesters.length === 0 ? (
            <p className="text-[15px] text-ink-2">None waiting.</p>
          ) : (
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
          )}
        </Card>
      </div>
    </main>
  );
}
