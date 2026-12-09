import { redirect } from "next/navigation";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken, listSkippedMealsForDate } from "@/lib/data";
import { todayIST, minutesSinceMidnightIST } from "@/lib/date";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { ALPHA_BETA_LINE } from "@/lib/report";
import { DeleteMyDataButton } from "@/components/DeleteMyDataButton";
import { UsualMealsCard } from "@/components/UsualMealsCard";
import { HomeScreenHelpCard } from "@/components/HomeScreenHelpCard";
import { usualSlotsOrDefault, suggestedSlotNow } from "@/lib/slots";
import { TesterNavShell } from "@/components/nav/TesterNavBar";
import { adminWhatsAppLink } from "@/lib/upi";

export default async function AboutPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester) redirect("/link-needed");
  if (tester.status === "paused") redirect("/paused");

  const usualSlugs = usualSlotsOrDefault(tester.usualSlots);
  const today = todayIST();
  const todaysSkipped = await listSkippedMealsForDate(tester.id, today);
  const suggestedSlot = suggestedSlotNow({
    minutesSinceMidnight: minutesSinceMidnightIST(),
    usualSlugs,
    skippedSlugsToday: todaysSkipped.map((s) => s.slot),
  });
  const targets = tester.targets as {
    calories: number;
    protein_g: number;
    fibre_g: number;
    water_ml: number;
  } | null;

  return (
    <TesterNavShell active="me" snapHref={`/log/${suggestedSlot}?suggested=1`} weekBadge={false}>
    <Screen>
      <div>
        <Label>Me</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          {tester.firstName}
          {tester.ageBand && <span className="text-ink-2 font-normal"> · {tester.ageBand}</span>}
        </h1>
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
        <UsualMealsCard initialUsualSlots={usualSlugs} />
      </Card>

      {targets && (
        <Card>
          <h2 className="text-[17px] font-semibold mb-3">My targets</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[13px] text-ink-2">Calories</p>
              <p className="text-[22px] font-bold text-green">~{targets.calories.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-[13px] text-ink-2">Protein</p>
              <p className="text-[22px] font-bold text-green">{targets.protein_g} g</p>
            </div>
            <div>
              <p className="text-[13px] text-ink-2">Fibre</p>
              <p className="text-[22px] font-bold text-green">{targets.fibre_g} g</p>
            </div>
            <div>
              <p className="text-[13px] text-ink-2">Water</p>
              <p className="text-[22px] font-bold text-green">{(targets.water_ml / 1000).toLocaleString()} L</p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <h2 className="text-[17px] font-semibold mb-2">Add ThaliLens to your home screen</h2>
        <HomeScreenHelpCard />
      </Card>

      <Card>
        <h2 className="text-[17px] font-semibold mb-2">Questions or problems</h2>
        {adminWhatsAppLink() ? (
          <a
            href={adminWhatsAppLink()!}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[15px] text-green font-semibold underline"
          >
            Message Abhijit on WhatsApp any time.
          </a>
        ) : (
          <p className="text-[15px] text-ink-2">Message Abhijit on WhatsApp any time.</p>
        )}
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
    </Screen>
    </TesterNavShell>
  );
}
