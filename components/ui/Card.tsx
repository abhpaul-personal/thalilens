import { HTMLAttributes } from "react";
import clsx from "@/lib/clsx";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx(
        "bg-card border border-line rounded-[20px] p-5",
        className
      )}
      {...props}
    />
  );
}
