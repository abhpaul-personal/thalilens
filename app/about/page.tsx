import { redirect } from "next/navigation";
import Link from "next/link";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { ALPHA_BETA_LINE } from "@/lib/report";
import { DeleteMyDataButton } from "@/components/DeleteMyDataButton";
import { UsualMealsCard } from "@/components/UsualMealsCard";
import { usualSlotsOrDefault } from "@/lib/slots";

export default async function AboutPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  return (
    <Screen>
      <div className="pt-2">
        <Label>About</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">ThaliLens Alpha</h1>
      </div>

      <Card>
        <p className="text-[15px] text-ink mb-3">
          ThaliLens Alpha is a web preview for a small group of testers. The iPhone and Android apps
          come in the beta phase in early 2027.
        </p>
        <p className="text-[15px] text-ink-2">
          Snap a photo of your plate and ThaliLens estimates calories, protein, carbs and fibre —
          looking for recognisable dishes, a reference for portion size, and how much hidden oil or
          ghee is likely. Estimates are built from the Indian Food Composition Tables (IFCT 2017) and
          checked against ICMR-NIN targets for your age and goal. A confidence score tells you how
          sure it is; when it isn&apos;t sure, it asks one quick question instead of guessing.
        </p>
      </Card>

      <Card>
        <h2 className="text-[17px] font-semibold mb-2">My usual meals</h2>
        <UsualMealsCard initialUsualSlots={usualSlotsOrDefault(tester.usualSlots)} />
      </Card>

      <Card>
        <h2 className="text-[17px] font-semibold mb-2">Questions or problems</h2>
        <p className="text-[15px] text-ink-2">Message Abhijit on WhatsApp any time.</p>
      </Card>

      <Card>
        <h2 className="text-[17px] font-semibold mb-2">Your data</h2>
        <p className="text-[15px] text-ink-2 mb-3">
          No meal photo is ever stored — only the numbers and item names ThaliLens reads from it.
          You can ask for everything else (your meals, refills, water, activity and reports) to be
          permanently deleted at any time.
        </p>
        <DeleteMyDataButton />
      </Card>

      <p className="text-[13px] text-ink-2 text-center">{ALPHA_BETA_LINE}</p>

      <Link href="/today" className="text-[15px] text-green font-semibold underline self-start">
        Back to Today
      </Link>
    </Screen>
  );
}
