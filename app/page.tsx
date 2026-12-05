import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { AlphaBadge } from "@/components/ui/AlphaBadge";

export default function Home() {
  return (
    <Screen className="justify-center">
      <Card className="text-center flex flex-col items-center gap-3">
        <AlphaBadge />
        <h1 className="text-[20px] font-bold">ThaliLens Alpha</h1>
        <p className="text-[15px] text-ink-2">
          Open ThaliLens using the personal link the ThaliLens team sent you.
        </p>
      </Card>
    </Screen>
  );
}
