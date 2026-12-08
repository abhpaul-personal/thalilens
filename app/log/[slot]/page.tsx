import { redirect, notFound } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { todayIST, isBeforeStartFor } from "@/lib/date";
import { isValidSlot, slotLabel } from "@/lib/slots";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { SnapFlow } from "./SnapFlow";

export default async function LogSlotPage({
  params,
}: {
  params: Promise<{ slot: string }>;
}) {
  const { slot } = await params;
  if (!isValidSlot(slot)) notFound();

  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");
  if (!tester.goal) redirect("/setup");

  const date = todayIST();
  const isPractice = isBeforeStartFor(tester.startDate, date);

  return (
    <Screen>
      <div className="flex flex-col gap-1 pt-2">
        <Label>Snap and estimate</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          {slotLabel(slot)}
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
