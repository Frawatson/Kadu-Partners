/**
 * KaduPillInput — Pill-shaped input matching the design system.
 * Specs: height 58px, border-radius 100px, bg #FCFBFB, font Satoshi.
 *
 * Accepts every native <input> prop. Pass `label` (with `id`) to render a
 * visually-hidden <label> for screen readers. Use `onValueChange` for the
 * common string-only callback; pass a native `onChange` if you need the
 * full event.
 */

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface KaduPillInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  /** Optional left slot (e.g. country code, search icon). */
  prefix?: ReactNode;
  /** Optional right slot (e.g. eye toggle button). */
  suffix?: ReactNode;
  /** Visually-hidden label rendered when both `id` and `label` are set. */
  label?: string;
  /** Convenience callback that receives the raw string value. */
  onValueChange?: (value: string) => void;
  /** Show error styling (red ring). */
  hasError?: boolean;
}

export const KaduPillInput = forwardRef<HTMLInputElement, KaduPillInputProps>(
  function KaduPillInput(
    {
      prefix,
      suffix,
      label,
      onValueChange,
      onChange,
      hasError,
      className,
      id,
      ...rest
    },
    ref,
  ) {
    return (
      <div
        className={cn(
          "flex items-center w-full",
          "h-[58px] rounded-full",
          "bg-kadu-white",
          "transition-all",
          hasError && "ring-2 ring-kadu-danger",
          className,
        )}
      >
        {label && id && (
          <label htmlFor={id} className="sr-only">
            {label}
          </label>
        )}
        {prefix && (
          <div className="flex items-center shrink-0 pl-5 pr-1 border-r border-gray-200/60">
            {prefix}
          </div>
        )}
        <input
          ref={ref}
          id={id}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={cn(
            "flex-1 min-w-0 h-full bg-transparent outline-none",
            "font-satoshi text-[14px] text-kadu-navy placeholder:text-kadu-gray/60",
            prefix ? "px-3" : "px-5",
            suffix ? "pr-3" : "",
          )}
          {...rest}
        />
        {suffix && (
          <div className="flex items-center shrink-0 pr-4">{suffix}</div>
        )}
      </div>
    );
  },
);
