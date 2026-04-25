/**
 * KaduPillInput — Pill-shaped input matching the mobile design system.
 * Specs: height 58px, border-radius 100px, bg #FCFBFB, font Satoshi.
 * Supports optional left prefix and right suffix (e.g. eye toggle).
 */

import { cn } from "@/lib/utils";

interface KaduPillInputProps {
  /** Optional left slot (e.g. country code button). */
  prefix?: React.ReactNode;
  /** Optional right slot (e.g. eye toggle button). */
  suffix?: React.ReactNode;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoFocus?: boolean;
  inputMode?: "text" | "numeric" | "tel" | "email";
  autoComplete?: string;
  maxLength?: number;
  required?: boolean;
  id?: string;
  className?: string;
  hasError?: boolean;
}

export function KaduPillInput({
  prefix,
  suffix,
  placeholder,
  value,
  onChange,
  type = "text",
  autoFocus,
  inputMode,
  autoComplete,
  maxLength,
  required,
  id,
  className,
  hasError,
}: KaduPillInputProps) {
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
      {prefix && (
        <div className="flex items-center shrink-0 pl-5 pr-1 border-r border-gray-200/60">
          {prefix}
        </div>
      )}
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        inputMode={inputMode}
        autoComplete={autoComplete}
        maxLength={maxLength}
        required={required}
        className={cn(
          "flex-1 min-w-0 h-full bg-transparent outline-none",
          "font-satoshi text-[14px] text-kadu-navy placeholder:text-kadu-gray/60",
          prefix ? "px-3" : "px-5",
          suffix ? "pr-3" : "",
        )}
      />
      {suffix && (
        <div className="flex items-center shrink-0 pr-4">
          {suffix}
        </div>
      )}
    </div>
  );
}
