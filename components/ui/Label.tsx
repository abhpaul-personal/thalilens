import { HTMLAttributes } from "react";
import clsx from "@/lib/clsx";

export function Label({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={clsx(
        "block text-[13px] font-bold uppercase tracking-[0.08em] text-label",
        className
      )}
      {...props}
    />
  );
}
