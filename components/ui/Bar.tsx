import clsx from "@/lib/clsx";

export function Bar({
  fraction,
  colorClassName = "bg-green",
}: {
  fraction: number;
  colorClassName?: string;
}) {
  const pct = Math.max(0, Math.min(1, fraction)) * 100;
  return (
    <div className="h-[10px] w-full rounded-full bg-line overflow-hidden">
      <div
        className={clsx("h-full rounded-full", colorClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
