import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getTesterByToken } from "@/lib/data";
import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { AlphaBadge } from "@/components/ui/AlphaBadge";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { PrimaryButton } from "@/components/ui/PrimaryButton";

export default async function JoinDonePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const tester = token ? await getTesterByToken(token) : null;
  if (!tester) notFound();

  const host = (await headers()).get("host");
  const link = `https://${host}/t/${tester.token}`;

  return (
    <Screen>
      <div className="flex flex-col items-center gap-2 pt-6 text-center">
        <AlphaBadge />
        <h1 className="text-[26px] font-bold tracking-[-0.5px]">You&apos;re in, {tester.firstName}</h1>
      </div>

      <Card className="flex flex-col gap-3">
        <p className="text-[15px] text-ink">
          This is your personal ThaliLens link. Save it or add ThaliLens to your home screen. Abhijit
          will also send it to you on WhatsApp.
        </p>
        <p className="text-[14px] text-ink-2 break-all bg-bg border border-line rounded-[12px] px-3 py-2">
          {link}
        </p>
        <CopyLinkButton link={link} />
      </Card>

      <a href={`/t/${tester.token}`} className="w-full">
        <PrimaryButton type="button" className="w-full">
          Open ThaliLens
        </PrimaryButton>
      </a>
    </Screen>
  );
}
