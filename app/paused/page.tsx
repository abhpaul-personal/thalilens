import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";

export default function PausedPage() {
  return (
    <Screen className="justify-center">
      <Card className="text-center">
        <p className="text-[15px] text-ink-2">
          Your ThaliLens test is paused. Message Abhijit on WhatsApp if this
          is a mistake.
        </p>
      </Card>
    </Screen>
  );
}
