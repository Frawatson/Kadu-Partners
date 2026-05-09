/**
 * KaduSwitch — visually-styled toggle backed by a native checkbox.
 *
 * Native `<input type="checkbox">` keeps a11y semantics correct
 * (announced as a checkbox by SR; Space toggles by default; focus
 * behaviour native). The visible "track + thumb" is a pair of
 * decorative spans.
 *
 * Callers MUST pass `aria-label` or `aria-labelledby` since the
 * label is purely visual (the descriptive text lives in the page's
 * `<NotificationToggleRow>`).
 */

import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface KaduSwitchProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "onChange" | "checked" | "size"
  > {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
}

export const KaduSwitch = forwardRef<HTMLInputElement, KaduSwitchProps>(
  function KaduSwitch(
    { checked, onCheckedChange, disabled, className, ...rest },
    ref,
  ) {
    return (
      <label
        className={cn(
          "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
          checked ? "bg-kadu-navy" : "bg-[#d1d5db]",
          disabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer",
          "focus-within:ring-2 focus-within:ring-kadu-navy focus-within:ring-offset-2",
          className,
        )}
      >
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          onChange={(e) => onCheckedChange(e.target.checked)}
          disabled={disabled}
          className="sr-only"
          {...rest}
        />
        <span
          aria-hidden
          className={cn(
            "absolute size-5 rounded-full bg-white shadow transition-transform",
            checked ? "left-5" : "left-0.5",
          )}
        />
      </label>
    );
  },
);
