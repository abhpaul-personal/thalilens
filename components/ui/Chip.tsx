"use client";

import { ButtonHTMLAttributes } from "react";
import clsx from "@/lib/clsx";

type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function Chip({ selected, className, ...props }: ChipProps) {
  return (
    <button
      type="button"
      className={clsx(
        "rounded-full border-[1.5px] px-4 py-2.5 text-[15px] font-semibold transition-colors",
        selected
          ? "bg-green border-green text-white"
          : "bg-transparent border-green text-green",
        className
      )}
      {...props}
    />
  );
}
