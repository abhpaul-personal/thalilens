import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";

export default function LinkNeeded() {
  return (
    <Screen className="justify-center">
      <Card className="text-center">
        <h1 className="text-[20px] font-bold mb-2">
          You need your personal link
        </h1>
        <p className="text-[15px] text-ink-2">
          Open ThaliLens with the personal link the ThaliLens team sent you.
          It looks like{" "}
          <code className="text-[13px]">thalilens-alpha.vercel.app/t/</code>{" "}
          followed by a code.
        </p>
      </Card>
    </Screen>
  );
}
