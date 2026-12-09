import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { SetupForm } from "./SetupForm";

export default async function SetupPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  return (
    <Screen>
      <div className="flex flex-col gap-1 pt-2">
        <Label>Let&apos;s set you up</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          A little about you
        </h1>
      </div>
      <SetupForm
        initialFirstName={tester.firstName}
        initialAgeBand={tester.ageBand}
        initialUsualSlots={tester.usualSlots}
      />
    </Screen>
  );
}
