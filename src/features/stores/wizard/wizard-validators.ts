/**
 * Per-step validity predicates. Pure functions — the layout reads these
 * to enable/disable the Next button.
 *
 * Email check follows the same shape as PR-1B's forgot-password
 * `isLikelyEmail` (no regex, sonarjs-friendly).
 */

import type { WizardData } from "./wizard-context";

const MIN_PHONE_DIGITS = 7;

function isLikelyEmail(value: string | undefined): boolean {
  if (!value) return false;
  if (value.includes(" ")) return false;
  const at = value.indexOf("@");
  const lastAt = value.lastIndexOf("@");
  if (at < 1 || at !== lastAt) return false;
  const dot = value.lastIndexOf(".");
  return dot >= at + 2 && dot < value.length - 1;
}

function isPhoneish(value: string | undefined): boolean {
  if (!value) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= MIN_PHONE_DIGITS;
}

function isNonEmpty(value: string | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function isStep1Valid(d: WizardData): boolean {
  return (
    isNonEmpty(d.storeName) &&
    isNonEmpty(d.category) &&
    isLikelyEmail(d.storeEmail) &&
    isPhoneish(d.storePhone)
  );
}

export function isStep2Valid(d: WizardData): boolean {
  return (
    isNonEmpty(d.contactPerson) &&
    isLikelyEmail(d.contactEmail) &&
    isPhoneish(d.contactPhone)
  );
}

export function isStep3Valid(d: WizardData): boolean {
  return (
    isNonEmpty(d.addressLine1) &&
    isNonEmpty(d.country) &&
    isNonEmpty(d.city) &&
    isNonEmpty(d.state)
  );
}
