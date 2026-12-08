import { listTesters } from "@/lib/data";
import { todayIST, latestStartDate } from "@/lib/date";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { JoinForm } from "./JoinForm";

const MAX_SIGNUPS = 40;

export const dynamic = "force-dynamic";

export default async function JoinPage() {
  const today = todayIST();
  const all = await listTesters();
  const signupCount = all.filter((t) => t.code.startsWith("J")).length;
  const closed = today > latestStartDate() || signupCount >= MAX_SIGNUPS;

  return (
    <Screen>
      <div className="flex flex-col items-center gap-2 pt-6 text-center">
        <AlphaBadge />
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">Welcome to ThaliLens Alpha</h1>
        <p className="text-[15px] text-ink-2">
          Your 7 days start whenever you join in December. A web link, nothing to install, about a
          minute per meal.
        </p>
      </div>

      {closed ? (
        <Card>
          <p className="text-[15px] text-ink-2">
            Sign-ups have closed for ThaliLens Alpha this round. Thanks for your interest!
          </p>
        </Card>
      ) : (
        <Card>
          <JoinForm />
        </Card>
      )}
    </Screen>
  );
}
