import { Screen } from "@/components/ui/Screen";
import { Logo } from "@/components/ui/Logo";
import { ConsentForm } from "./ConsentForm";

const CONSENT_POINTS = [
  "This is a 7-day test for adults, from 11 to 17 December.",
  "Your meal photos are analysed and then deleted. Only the numbers are kept.",
  "The numbers are estimates to help you notice patterns. They are not medical advice, a diagnosis or a diet plan.",
  "Please keep faces out of photos.",
  "You can stop anytime, and ask for your data to be deleted.",
];

export default function ConsentPage() {
  return (
    <Screen>
      <div className="flex-1 flex flex-col gap-5 pt-2">
        <Logo size={40} />
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          Welcome to ThaliLens Alpha
        </h1>
        <p className="text-[15px] text-ink-2">
          ThaliLens Alpha is a web preview for a small group of testers. The
          iPhone and Android apps come in the beta phase in early 2027.
        </p>
        <ul className="flex flex-col gap-3">
          {CONSENT_POINTS.map((point) => (
            <li key={point} className="text-[15px] text-ink-2 leading-snug">
              {point}
            </li>
          ))}
        </ul>
        <div className="flex-1" />
        <ConsentForm />
      </div>
    </Screen>
  );
}
