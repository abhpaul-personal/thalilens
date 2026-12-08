import Link from "next/link";
import { listTesters, listMealsForDate, getDayStatus } from "@/lib/data";
import { todayIST, dayOfTestFor } from "@/lib/date";
import { SLOTS } from "@/lib/slots";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { TestDigestButton } from "@/components/admin/TestDigestButton";

export const dynamic = "force-dynamic";

function slotState(
  slotMeals: { isPractice: boolean }[],
  date: string,
  today: string,
  startDate: string | null
): "logged" | "practice" | "not-yet" | "missed" | "n/a" {
  if (slotMeals.length > 0) {
    return slotMeals.some((m) => m.isPractice) ? "practice" : "logged";
  }
  if (date === today) return "not-yet";
  if (!startDate || date < startDate) return "n/a";
  return "missed";
}

const STATE_LABEL: Record<string, string> = {
  logged: "Logged",
  practice: "Practice",
  "not-yet": "Not yet",
  missed: "Missed",
  "n/a": "—",
};

const STATE_CLASS: Record<string, string> = {
  logged: "text-green font-semibold",
  practice: "text-amber font-semibold",
  "not-yet": "text-ink-2",
  missed: "text-alert font-semibold",
  "n/a": "text-ink-2",
};

export default async function BoardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: rawDate } = await searchParams;
  const today = todayIST();
  const date = rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : today;

  const testers = await listTesters();
  const rows = await Promise.all(
    testers.map(async (t) => {
      const meals = await listMealsForDate(t.id, date);
      const dayStatus = await getDayStatus(t.id, date);
      return { tester: t, meals, dayStatus };
    })
  );

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-5xl mx-auto px-6 py-8 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div>
            <Label>Admin · A2</Label>
            <h1 className="text-[26px] font-bold tracking-[-0.5px]">Board</h1>
          </div>
          <Link href="/admin" className="text-[13px] text-green font-semibold underline">
            Testers
          </Link>
        </div>

        <Card>
          <form method="GET" className="flex items-end gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-[13px] text-ink-2">Date</label>
              <input
                type="date"
                name="date"
                defaultValue={date}
                className="bg-bg border border-line rounded-[12px] px-3 py-2 text-[15px]"
              />
            </div>
            <button
              type="submit"
              className="rounded-full border-2 border-green text-green font-semibold text-[14px] px-4 py-2"
            >
              Filter
            </button>
          </form>
        </Card>

        <Card>
          <TestDigestButton date={date} />
        </Card>

        <Card className="p-0 overflow-hidden overflow-x-auto">
          <table className="w-full text-[14px] whitespace-nowrap">
            <thead>
              <tr className="text-left text-[12px] text-label uppercase tracking-wide border-b border-line">
                <th className="px-3 py-3">Tester</th>
                <th className="px-3 py-3">Day</th>
                {SLOTS.map((s) => (
                  <th key={s.slug} className="px-3 py-3">
                    {s.label}
                  </th>
                ))}
                <th className="px-3 py-3">Water</th>
                <th className="px-3 py-3">Activity</th>
                <th className="px-3 py-3">Report</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ tester, meals, dayStatus }) => (
                <tr key={tester.id} className="border-b border-line last:border-0">
                  <td className="px-3 py-3 font-semibold">
                    <Link
                      href={`/admin/testers/${tester.code}`}
                      className="underline"
                    >
                      {tester.code} — {tester.firstName}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-ink-2">
                    {dayOfTestFor(tester.startDate, date) > 0
                      ? `Day ${dayOfTestFor(tester.startDate, date)} of 7`
                      : "Practice"}
                  </td>
                  {SLOTS.map((s) => {
                    const slotMeals = meals.filter((m) => m.slot === s.slug);
                    const state = slotState(slotMeals, date, today, tester.startDate);
                    return (
                      <td key={s.slug} className={`px-3 py-3 ${STATE_CLASS[state]}`}>
                        {STATE_LABEL[state]}
                        {slotMeals.length > 0 && (
                          <span className="ml-1 text-[12px] text-ink-2">
                            ({slotMeals.map((m) => (m.entryType === "photo" ? "📷" : "✎")).join("")})
                          </span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3">
                    {dayStatus && !dayStatus.waterNotSent ? "Sent" : "Not sent"}
                  </td>
                  <td className="px-3 py-3">
                    {dayStatus && !dayStatus.activityNotSent ? "Sent" : "Not sent"}
                  </td>
                  <td className="px-3 py-3">
                    {dayStatus?.reportViewedAt ? "Viewed" : "Not viewed"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </main>
  );
}
