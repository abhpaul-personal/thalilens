import { listTestersWithLastActive } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { TesterDangerActions } from "@/components/admin/TesterDangerActions";

export const dynamic = "force-dynamic";

// Part 10: the public demo's admin landing page — just what's needed to
// keep an eye on demo accounts. The old A1 tester-management screen (add a
// tester, edit start dates, copy links) moved to /admin/testers.
export default async function AdminPage() {
  const testers = await listTestersWithLastActive();
  const demoTesters = testers.filter((t) => t.code.startsWith("DEMO-"));

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div>
          <Label>Admin</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">
            Demo accounts ({demoTesters.length})
          </h1>
        </div>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[15px] min-w-[560px]">
              <thead>
                <tr className="text-left text-[13px] text-label uppercase tracking-wide border-b border-line">
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Last active</th>
                  <th className="px-4 py-3">Manage</th>
                </tr>
              </thead>
              <tbody>
                {demoTesters.map((t) => (
                  <tr key={t.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 font-semibold">{t.code}</td>
                    <td className="px-4 py-3 text-ink-2">{t.createdAt.toLocaleString()}</td>
                    <td className="px-4 py-3 text-ink-2">{t.lastActiveAt.toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <TesterDangerActions testerId={t.id} code={t.code} firstName={t.firstName} status={t.status} />
                    </td>
                  </tr>
                ))}
                {demoTesters.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-ink-2">
                      No demo accounts yet.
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
