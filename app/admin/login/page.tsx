import { Screen } from "@/components/ui/Screen";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import { adminLogin } from "./actions";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <Screen className="justify-center">
      <Card className="flex flex-col gap-4">
        <h1 className="text-[20px] font-bold">Admin login</h1>
        {error && (
          <p className="text-[14px] text-alert">Wrong password. Try again.</p>
        )}
        <form action={adminLogin} className="flex flex-col gap-4">
          <input
            name="password"
            type="password"
            placeholder="Admin password"
            autoFocus
            className="bg-bg border border-line rounded-[16px] px-4 py-3 text-[17px]"
          />
          <PrimaryButton>Log in</PrimaryButton>
        </form>
      </Card>
    </Screen>
  );
}
