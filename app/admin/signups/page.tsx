import Link from "next/link";
import { listAllSignups } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { SignupStatusSelect } from "@/components/admin/SignupStatusSelect";

export const dynamic = "force-dynamic";

export default async function AdminSignupsPage() {
  const rows = await listAllSignups();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A9</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Sign-ups</h1>
          </div>
          <Link href="/admin" className="text-[13px] text-green font-semibold underline">
            Testers
          </Link>
        </div>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[15px] min-w-[600px]">
              <thead>
                <tr className="text-left text-[13px] text-label uppercase tracking-wide border-b border-line">
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Age band</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ signup, tester }) => (
                  <tr key={signup.id} className="border-b border-line last:border-0">
                    <td className="px-4 py-3 text-ink-2">
                      {signup.createdAt.toISOString().slice(0, 16).replace("T", " ")}
                    </td>
                    <td className="px-4 py-3 font-semibold">{tester.code}</td>
                    <td className="px-4 py-3">{signup.firstName}</td>
                    <td className="px-4 py-3 text-ink-2">{signup.ageBand ?? "—"}</td>
                    <td className="px-4 py-3">
                      <SignupStatusSelect id={signup.id} status={signup.status} />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-6 text-center text-ink-2">
                      No sign-ups yet.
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
