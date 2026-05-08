/**
 * Per-step validity predicates. Pure functions — the layout reads these
 * to enable/disable the Next button.
 *
 * Email check follows the same shape as PR-1B's forgot-password
 * `isLikelyEmail` (no regex, sonarjs-friendly).
 */

import type { WizardData } from "./wizard-context";
import { WIZARD_DAYS } from "./wizard-context";

const MIN_PHONE_DIGITS = 7;
const MIN_PHOTOS = 1;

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

/**
 * Step 4 — Hours.
 *
 * Rules: at least one day open, and every open day has both times set
 * with `closeTime > openTime` (lexicographic compare on "HH:MM" works
 * because both are 5-char zero-padded 24h strings).
 */
export function isStep4Valid(d: WizardData): boolean {
  const hours = d.hours;
  if (!hours) return false;

  let anyOpen = false;
  for (const day of WIZARD_DAYS) {
    const entry = hours[day];
    if (!entry?.open) continue;
    anyOpen = true;
    if (!entry.openTime || !entry.closeTime) return false;
    if (entry.closeTime <= entry.openTime) return false;
  }
  return anyOpen;
}

/**
 * Step 5 — Photos. At least one storefront photo URL.
 */
export function isStep5Valid(d: WizardData): boolean {
  return Array.isArray(d.photos) && d.photos.length >= MIN_PHOTOS;
}
