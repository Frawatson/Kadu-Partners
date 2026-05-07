/**
 * Password strength meter — pure-derivation component.
 *
 * Renders a 3-bar meter + a checklist of the 5 rules from Figma 1080:609.
 * State is derived from the `password` prop only. The exported
 * `evaluatePassword(password)` helper returns the same evaluation so
 * call sites can gate `submit` on `evaluation.isValid`.
 *
 * Bar mapping (number of filled bars, by # rules passed):
 *   0       → 0 filled, "Too weak"
 *   1–2     → 1 red,    "Weak"
 *   3–4     → 1 red + 1 orange, "Good"
 *   5       → all 3 (red + orange + green), "Strong"
 */

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PasswordRule {
  /** Stable id used as React key + for testing. */
  id: string;
  /** Visible label rendered next to the tick/cancel icon. */
  label: string;
  /** Returns true when the password satisfies the rule. */
  test: (password: string) => boolean;
}

export const DEFAULT_PASSWORD_RULES: readonly PasswordRule[] = [
  { id: "length", label: "Be at least 12 characters", test: (p) => p.length >= 12 },
  { id: "lowercase", label: "Include 1 lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "uppercase", label: "Include 1 uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "special", label: "Include 1 special character", test: (p) => /[^a-zA-Z\d]/.test(p) },
  { id: "number", label: "Include 1 number", test: (p) => /\d/.test(p) },
];

export type StrengthLabel = "Too weak" | "Weak" | "Good" | "Strong";

export interface PasswordEvaluation {
  passedIds: ReadonlySet<string>;
  score: number;
  label: StrengthLabel;
  /** 0–3 — how many of the three meter segments are filled. */
  filledBars: 0 | 1 | 2 | 3;
  /** True when every rule passes. */
  isValid: boolean;
}

export function evaluatePassword(
  password: string,
  rules: readonly PasswordRule[] = DEFAULT_PASSWORD_RULES,
): PasswordEvaluation {
  const passedIds = new Set<string>();
  for (const rule of rules) {
    if (rule.test(password)) passedIds.add(rule.id);
  }
  const score = passedIds.size;
  const total = rules.length;

  let label: StrengthLabel;
  let filledBars: PasswordEvaluation["filledBars"];

  // Order matters: a 2-rule custom set with score=2 must hit "Strong"
  // before the score<=2 "Weak" branch.
  if (score === 0) {
    label = "Too weak";
    filledBars = 0;
  } else if (score >= total) {
    label = "Strong";
    filledBars = 3;
  } else if (score <= 2) {
    label = "Weak";
    filledBars = 1;
  } else {
    label = "Good";
    filledBars = 2;
  }

  return {
    passedIds,
    score,
    label,
    filledBars,
    isValid: score === total,
  };
}

interface PasswordStrengthMeterProps {
  password: string;
  rules?: readonly PasswordRule[];
  /** Optional `id` for the wrapping element so callers can `aria-describedby` an input to it. */
  id?: string;
  className?: string;
}

const BAR_COLORS = [
  "bg-[#ff2727]", // 1st bar — red
  "bg-[#e97007]", // 2nd bar — orange
  "bg-kadu-success", // 3rd bar — green (semantic token)
] as const;

const INACTIVE_BAR = "bg-[rgba(1,19,43,0.1)]";

export function PasswordStrengthMeter({
  password,
  rules = DEFAULT_PASSWORD_RULES,
  id,
  className,
}: PasswordStrengthMeterProps) {
  const evaluation = evaluatePassword(password, rules);

  return (
    <div id={id} className={cn("flex flex-col gap-[20px] w-full", className)}>
      {/* Label + bars */}
      <div className="flex flex-col gap-[13px]">
        <p
          className="font-geist text-[14px] font-medium text-kadu-navy"
          aria-live="polite"
        >
          {evaluation.label} password
        </p>
        <div className="flex gap-[10px]">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              aria-hidden
              className={cn(
                "h-[4px] flex-1 rounded-[100px]",
                idx < evaluation.filledBars ? BAR_COLORS[idx] : INACTIVE_BAR,
              )}
            />
          ))}
        </div>
      </div>

      {/* Rules checklist */}
      <ul className="flex flex-wrap gap-x-[10px] gap-y-[10px] m-0 p-0 list-none">
        {rules.map((rule) => {
          const passed = evaluation.passedIds.has(rule.id);
          return (
            <li key={rule.id} className="flex gap-[2px] items-center">
              {passed ? (
                <Check className="size-4 text-kadu-navy" aria-hidden />
              ) : (
                <X className="size-4 text-kadu-gray" aria-hidden />
              )}
              <span
                className={cn(
                  "font-geist text-[13px] leading-5",
                  passed ? "text-kadu-navy" : "text-kadu-gray",
                )}
              >
                {rule.label}
              </span>
              <span className="sr-only">
                {passed ? " (passed)" : " (not yet passed)"}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
