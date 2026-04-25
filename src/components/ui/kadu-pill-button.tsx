/**
 * KaduPillButton — Full-width pill button matching the mobile design system.
 * Specs: height 48px, border-radius 53px, bg #01132B, text white.
 */

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface KaduPillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  variant?: "primary" | "ghost";
}

export function KaduPillButton({
  children,
  className,
  disabled,
  isLoading,
  variant = "primary",
  ...props
}: KaduPillButtonProps) {
  const isDisabled = disabled || isLoading;

  if (variant === "ghost") {
    return (
      <button
        type="button"
        disabled={isDisabled}
        className={cn(
          "flex w-full max-w-[499px] items-center justify-center gap-2",
          "h-[48px] rounded-full",
          "font-satoshi text-[14px] font-medium",
          "text-kadu-navy transition-colors hover:opacity-70",
          "disabled:opacity-50 disabled:cursor-not-allowed",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <button
      type="submit"
      disabled={isDisabled}
      className={cn(
        "flex w-full max-w-[499px] items-center justify-center gap-2",
        "h-[48px] rounded-[53px]",
        "font-geist text-[14px] font-medium tracking-[-0.42px]",
        "transition-colors outline-none",
        "bg-kadu-navy text-white",
        "hover:bg-kadu-navy-dark",
        "disabled:opacity-50 disabled:cursor-not-allowed",
        className,
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="size-4 animate-spin" /> : children}
    </button>
  );
}
