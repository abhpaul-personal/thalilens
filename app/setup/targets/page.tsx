import { redirect } from "next/navigation";
import Link from "next/link";
import { getTesterToken } from "@/lib/auth";
import { getTesterByToken } from "@/lib/data";
import { targetsSourceLine } from "@/lib/targets";
import { Screen } from "@/components/ui/Screen";
import { Label } from "@/components/ui/Label";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

export default async function TargetsPage() {
  const token = await getTesterToken();
  if (!token) redirect("/link-needed");
  const tester = await getTesterByToken(token);
  if (!tester || !tester.targets) redirect("/setup");
  if (tester.status === "paused") redirect("/paused");

  const targets = tester.targets as {
    calories: number;
    protein_g: number;
    fibre_g: number;
    water_ml: number;
  };

  return (
    <Screen>
      <div className="flex flex-col gap-1 pt-2">
        <Label>Your daily targets</Label>
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">
          Made for you, age {tester.ageBand}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-[15px] text-ink-2">Calories</p>
          <p className="text-[34px] font-bold text-green">
            ~{targets.calories.toLocaleString()}
          </p>
        </Card>
        <Card>
          <p className="text-[15px] text-ink-2">Protein</p>
          <p className="text-[34px] font-bold text-green">{targets.protein_g} g</p>
        </Card>
        <Card>
          <p className="text-[15px] text-ink-2">Fibre</p>
          <p className="text-[34px] font-bold text-green">{targets.fibre_g} g</p>
        </Card>
        <Card>
          <p className="text-[15px] text-ink-2">Water</p>
          <p className="text-[34px] font-bold text-green">
            {(targets.water_ml / 1000).toLocaleString()} L
          </p>
        </Card>
      </div>

      <Card>
        <p className="text-[17px] font-semibold mb-1">How we estimate</p>
        <p className="text-[15px] text-ink-2">{targetsSourceLine}</p>
      </Card>

      <div className="flex-1" />
      <Link href="/today">
        <PrimaryButton type="button">Start logging</PrimaryButton>
      </Link>
    </Screen>
  );
}
