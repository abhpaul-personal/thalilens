import { redirect, notFound } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { todayIST, isBeforeStartFor, isLoggingDateEditable } from "@/lib/date";
import { isValidSlot, slotLabel } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { SnapFlow } from "./SnapFlow";

export default async function LogSlotPage({
  params,
  searchParams,
}: {
  params: Promise<{ slot: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { slot } = await params;
  if (!isValidSlot(slot)) notFound();

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const today = todayIST();
  const { date: rawDate } = await searchParams;
  // Only today, or yesterday while its late-logging window is still open —
  // anything else (including a stale link after the window closes) falls
  // back to today rather than silently logging to the wrong day.
  const date = rawDate && isLoggingDateEditable(rawDate, today) ? rawDate : today;
  const isPractice = isBeforeStartFor(tester.startDate, date);

  return (
    <Screen>
      <div className="flex flex-col gap-1 pt-2">
        <Label>Snap and estimate</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          {slotLabel(slot)}
          {date !== today && <span className="text-ink-2 font-normal"> · for yesterday</span>}
        </h1>
      </div>
      <SnapFlow
        slot={slot}
        slotLabel={slotLabel(slot)}
        date={date}
        isPractice={isPractice}
      />
    </Screen>
  );
}
