import Link from "next/link";
import { getAdminBadgeCounts } from "@/lib/data";
import { Card } from "@/components/ui/Card";
import { Label } from "@/components/ui/Label";
import { MORE_ITEMS, type Badges } from "@/components/nav/AdminNav";

export const dynamic = "force-dynamic";

export default async function AdminMorePage() {
  const badges = await getAdminBadgeCounts();

  return (
    <main className="min-h-screen bg-bg">
      <div className="max-w-xl mx-auto px-6 py-8 flex flex-col gap-3">
        <div>
          <Label>Admin</Label>
          <h1 className="text-[26px] font-bold tracking-[-0.5px]">More</h1>
        </div>
        <Card className="p-0 overflow-hidden">
          {MORE_ITEMS.map((item, i) => {
            const count = item.badge ? (badges as Badges)[item.badge] : 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-4 py-3 text-[15px] ${
                  i > 0 ? "border-t border-line" : ""
                }`}
              >
                <span>{item.label}</span>
                {count > 0 && (
                  <span className="bg-amber text-ink text-[11px] font-semibold px-[7px] rounded-full leading-[18px]">
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </Card>
      </div>
    </main>
  );
}
