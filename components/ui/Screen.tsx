import { HTMLAttributes } from "react";
import clsx from "@/lib/clsx";

export function Screen({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <main className="min-h-screen bg-bg flex justify-center">
      <div
        className={clsx(
          "w-full max-w-[480px] px-5 pt-[max(env(safe-area-inset-top),20px)] pb-[max(env(safe-area-inset-bottom),20px)] flex flex-col gap-4",
          className
        )}
        {...props}
      />
    </main>
  );
}
