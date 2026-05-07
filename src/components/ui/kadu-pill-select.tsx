/**
 * KaduPillSelect — pill-styled native <select>.
 *
 * Wraps a native <select> for a11y/keyboard nav out of the box. The
 * placeholder is rendered as a hidden+disabled first option that shows
 * when `value === ""`. A chevron icon is overlaid; the option list itself
 * uses native browser styling.
 */

import { forwardRef, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KaduPillSelectOption {
  value: string;
  label: string;
}

interface KaduPillSelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  options: readonly KaduPillSelectOption[];
  /** Visually-hidden label rendered when both `id` and `label` are set. */
  label?: string;
  /** Rendered as a hidden+disabled first option when `value === ""`. */
  placeholder?: string;
  /** Convenience callback that receives the raw string value. */
  onValueChange?: (value: string) => void;
  /** Show error styling (red ring). */
  hasError?: boolean;
}

export const KaduPillSelect = forwardRef<HTMLSelectElement, KaduPillSelectProps>(
  function KaduPillSelect(
    {
      options,
      label,
      placeholder,
      onChange,
      onValueChange,
      hasError,
      value,
      className,
      id,
      ...rest
    },
    ref,
  ) {
    const isPlaceholder = value === undefined || value === "";

    return (
      <div
        className={cn(
          "relative flex items-center w-full",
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
        <select
          ref={ref}
          id={id}
          value={value}
          onChange={(e) => {
            onChange?.(e);
            onValueChange?.(e.target.value);
          }}
          className={cn(
            "appearance-none w-full h-full bg-transparent outline-none",
            "px-5 pr-12",
            "font-satoshi text-[14px]",
            // Match KaduPillInput's color treatment:
            //   placeholder state → muted; selected → dark navy.
            isPlaceholder ? "text-kadu-description" : "text-kadu-navy",
          )}
          {...rest}
        >
          {placeholder !== undefined && (
            <option value="" disabled hidden>
              {placeholder}
            </option>
          )}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden
          className="absolute right-5 top-1/2 size-5 -translate-y-1/2 text-kadu-gray pointer-events-none"
        />
      </div>
    );
  },
);
