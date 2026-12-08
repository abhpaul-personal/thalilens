import Link from "next/link";
import { listAllDeposits } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { DepositActions } from "@/components/admin/DepositActions";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  offered: "Offered",
  claimed: "Claimed paid",
  declined: "Declined",
  confirmed: "Confirmed received",
  refund_requested: "Refund requested",
  refunded: "Refunded",
};

export default async function AdminDepositsPage() {
  const rows = await listAllDeposits();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A5</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Deposits</h1>
          </div>
          <Link href="/admin/board" className="text-[13px] text-green font-semibold underline">
            Board
          </Link>
        </div>

        <Card className="flex flex-col gap-4">
          {rows.length === 0 && <p className="text-[15px] text-ink-2">None yet.</p>}
          {rows.map(({ deposit, tester }) => (
            <div key={deposit.id} className="border-b border-line pb-4 last:border-0">
              <p className="text-[15px] font-semibold">
                {tester.code} — {tester.firstName}
              </p>
              <p className="text-[14px] text-ink-2">
                Status: {STATUS_LABEL[deposit.status] ?? deposit.status}
                {deposit.refundedAt ? ` on ${deposit.refundedAt.toISOString().slice(0, 10)}` : ""}
              </p>
              {deposit.reference && (
                <p className="text-[13px] text-ink-2">Matched against: {deposit.reference}</p>
              )}
              <DepositActions testerId={tester.id} status={deposit.status} />
            </div>
          ))}
        </Card>
      </div>
    </main>
  );
}
