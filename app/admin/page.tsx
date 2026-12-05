import { listTesters } from "@/lib/data";

export const dynamic = "force-dynamic";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { createTesterAction, resetTokenAction } from "./actions";

export default async function AdminPage() {
  const testers = await listTesters();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-3xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div>
          <Label>Admin</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">Testers</h1>
        </div>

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
            <PrimaryButton className="w-auto px-6 min-h-[44px] py-2.5">
              Create
            </PrimaryButton>
          </form>
        </Card>

        <Card className="p-0 overflow-hidden">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-label uppercase tracking-wide border-b border-line">
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Link</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {testers.map((t) => (
                <tr key={t.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3 font-semibold">{t.code}</td>
                  <td className="px-4 py-3">{t.firstName}</td>
                  <td className="px-4 py-3 text-ink-2">{t.status}</td>
                  <td className="px-4 py-3">
                    <CopyLinkButton token={t.token} />
                  </td>
                  <td className="px-4 py-3">
                    <form action={resetTokenAction}>
                      <input type="hidden" name="testerId" value={t.id} />
                      <button
                        type="submit"
                        className="text-[13px] text-ink-2 underline"
                      >
                        Reset link
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
              {testers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-ink-2">
                    No testers yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </main>
  );
}
