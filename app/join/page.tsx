import { listTesters, logEvent } from "@/lib/data";
import { todayIST, latestStartDate } from "@/lib/date";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { Logo } from "@/components/ui/Logo";
import { JoinForm } from "./JoinForm";
import { parseSrc } from "@/lib/join";

const MAX_SIGNUPS = 40;

export const dynamic = "force-dynamic";

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ src?: string }>;
}) {
  const { src: rawSrc } = await searchParams;
  const src = parseSrc(rawSrc);

  const today = todayIST();
  const all = await listTesters();
  const signupCount = all.filter((t) => t.code.startsWith("J")).length;
  const closed = today > latestStartDate() || signupCount >= MAX_SIGNUPS;

  await logEvent(null, "join_page_viewed", src ? { src } : undefined);

  return (
    <Screen>
      <div className="flex flex-col items-center gap-2 pt-6 text-center">
        <Logo size={40} />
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
          <JoinForm src={src} />
        </Card>
      )}
    </Screen>
  );
}
