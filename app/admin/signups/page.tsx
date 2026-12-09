import Link from "next/link";
import { listAllSignups, listEventsByNameOnDate } from "@/lib/data";
import { todayIST, istDateRangeUtc } from "@/lib/date";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { SignupStatusSelect } from "@/components/admin/SignupStatusSelect";
import { TesterLinkCell } from "@/components/admin/TesterLinkCell";
import { TesterDangerActions } from "@/components/admin/TesterDangerActions";
import { EditTesterDetailsForm } from "@/components/admin/EditTesterDetailsForm";

export const dynamic = "force-dynamic";

export default async function AdminSignupsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: rawDate } = await searchParams;
  const today = todayIST();
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;

  const rows = await listAllSignups();
  const range = istDateRangeUtc(date);
  const [pageViews, formsStarted, submitted] = await Promise.all([
    listEventsByNameOnDate("join_page_viewed", range),
    listEventsByNameOnDate("join_form_started", range),
    listEventsByNameOnDate("join_submitted", range),
  ]);

  // Per-src breakdown (an event with no src is grouped as "(none)") — same
  // three counts, just split out by the ?src= tag.
  const srcOf = (e: { props: unknown }) => (e.props as { src?: string } | null)?.src || "(none)";
  const bySrc = new Map<string, { views: number; started: number; submitted: number }>();
  const bump = (src: string, key: "views" | "started" | "submitted") => {
    const row = bySrc.get(src) ?? { views: 0, started: 0, submitted: 0 };
    row[key] += 1;
    bySrc.set(src, row);
  };
  for (const e of pageViews) bump(srcOf(e), "views");
  for (const e of formsStarted) bump(srcOf(e), "started");
  for (const e of submitted) bump(srcOf(e), "submitted");
  const srcRows = Array.from(bySrc.entries()).sort((a, b) => b[1].views - a[1].views);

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

        <Card>
          <div className="flex items-center justify-between mb-3">
            <Label>/join funnel, anonymous</Label>
            <form method="GET" className="flex items-end gap-2">
              <input
                type="date"
                name="date"
                defaultValue={date}
                className="bg-bg border border-line rounded-[10px] px-2 py-1 text-[13px]"
              />
              <button
                type="submit"
                className="rounded-full border-2 border-green text-green font-semibold text-[12px] px-3 py-1"
              >
                Filter
              </button>
            </form>
          </div>
          <div className="flex gap-6">
            <div>
              <p className="text-[24px] font-bold text-green leading-none">{pageViews.length}</p>
              <p className="text-[13px] text-ink-2">Page views</p>
            </div>
            <div>
              <p className="text-[24px] font-bold text-green leading-none">{formsStarted.length}</p>
              <p className="text-[13px] text-ink-2">Form started</p>
            </div>
            <div>
              <p className="text-[24px] font-bold text-green leading-none">{submitted.length}</p>
              <p className="text-[13px] text-ink-2">Submitted</p>
            </div>
          </div>

          {srcRows.length > 0 && (
            <table className="w-full text-[13px] mt-4">
              <thead>
                <tr className="text-left text-[11px] text-label uppercase tracking-wide border-b border-line">
                  <th className="py-1 pr-3">Src</th>
                  <th className="py-1 pr-3">Views</th>
                  <th className="py-1 pr-3">Started</th>
                  <th className="py-1 pr-3">Submitted</th>
                </tr>
              </thead>
              <tbody>
                {srcRows.map(([src, counts]) => (
                  <tr key={src} className="border-b border-line last:border-0">
                    <td className="py-1 pr-3 font-semibold">{src}</td>
                    <td className="py-1 pr-3">{counts.views}</td>
                    <td className="py-1 pr-3">{counts.started}</td>
                    <td className="py-1 pr-3">{counts.submitted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-[15px] min-w-[1650px]">
              <thead>
                <tr className="text-left text-[13px] text-label uppercase tracking-wide border-b border-line">
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">WhatsApp</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Age band</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Home food</th>
                  <th className="px-4 py-3">Available 7 days</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Link</th>
                  <th className="px-4 py-3">Edit</th>
                  <th className="px-4 py-3">Manage</th>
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
                    <td className="px-4 py-3">
                      {signup.whatsappNumber ? (
                        <a
                          href={`https://wa.me/91${signup.whatsappNumber}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green font-semibold underline"
                        >
                          {signup.whatsappNumber}
                        </a>
                      ) : (
                        <span className="text-alert">Missing</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-2">{signup.city ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-2">
                      {tester.ageBand ?? <span className="text-alert">Missing</span>}
                    </td>
                    <td className="px-4 py-3 text-ink-2">{signup.phoneType ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-2">{signup.homeFood ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-2">{signup.availability ?? "—"}</td>
                    <td className="px-4 py-3 text-ink-2">
                      {[
                        signup.howHeard,
                        signup.referredBy ? `via ${signup.referredBy}` : null,
                        signup.src ? `src: ${signup.src}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <SignupStatusSelect id={signup.id} status={signup.status} />
                    </td>
                    <td className="px-4 py-3">
                      {/* /join already creates the tester and signs them in
                          immediately (T0) — there is no separate "create"
                          step, so this just re-shows their existing link. */}
                      <TesterLinkCell testerId={tester.id} initialToken={tester.token} />
                    </td>
                    <td className="px-4 py-3">
                      <EditTesterDetailsForm
                        testerId={tester.id}
                        initial={{
                          firstName: signup.firstName,
                          whatsappNumber: signup.whatsappNumber ?? "",
                          city: signup.city ?? "",
                          ageBand: tester.ageBand,
                          phoneType: signup.phoneType,
                          homeFood: signup.homeFood,
                          availability: signup.availability,
                          howHeard: signup.howHeard ?? "",
                          referredBy: signup.referredBy ?? "",
                          startDate: tester.startDate ?? "",
                          adminEditedAt: signup.adminEditedAt,
                        }}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <TesterDangerActions
                        testerId={tester.id}
                        code={tester.code}
                        firstName={tester.firstName}
                        status={tester.status}
                      />
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={14} className="px-4 py-6 text-center text-ink-2">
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
