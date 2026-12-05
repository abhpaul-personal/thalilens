import { ButtonHTMLAttributes } from "react";
import clsx from "@/lib/clsx";

export function PrimaryButton({
  className,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="submit"
      className={clsx(
        "w-full rounded-full bg-green text-white text-[17px] font-bold py-4 min-h-[52px]",
        "disabled:opacity-50",
        className
      )}
      disabled={disabled}
      {...props}
    />
  );
}
