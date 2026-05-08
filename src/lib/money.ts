/**
 * Money utilities.
 *
 * ALL monetary values in this codebase are integer minor-units —
 * "cents" by convention even when the currency isn't USD. For zero-
 * decimal currencies (JPY, KRW, etc.) the unit is the whole-currency
 * value (¥1234 = 1234, not 123400). `Intl.NumberFormat` handles the
 * scaling automatically when a currency code is passed.
 *
 * Currency code defaults to "USD". The wallet API will return an
 * explicit `currency` per response (W7.1 / closes audit L4); pass it
 * through to `formatCents` and the helper picks the right glyph + locale.
 */

const USD = "USD";

/** Country → IETF locale tag. Falls back to en-US for unknown values. */
export function localeForCountry(country?: string): string {
  if (!country) return "en-US";
  const normalised = country.trim().toLowerCase();
  switch (normalised) {
    case "lr":
    case "liberia":
      return "en-LR";
    case "us":
    case "usa":
    case "united states":
    case "united states of america":
      return "en-US";
    default:
      return "en-US";
  }
}

/**
 * Format integer minor-units as a currency string.
 *
 * formatCents(350)                    → "$3.50"   (defaults to USD)
 * formatCents(350, "USD")             → "$3.50"
 * formatCents(123450, "LRD", "en-LR") → Liberian-dollar formatted
 * formatCents(1234, "JPY", "ja-JP")   → "¥1,234"  (zero-decimal)
 *
 * Negatives keep the locale's native sign treatment (e.g. "-$3.50" in
 * en-US, "(L$3.50)" or similar in some locales).
 */
export function formatCents(
  cents: number,
  currency: string = USD,
  locale?: string,
): string {
  return new Intl.NumberFormat(locale ?? "en-US", {
    style: "currency",
    currency,
  }).format(cents / minorUnitDivisor(currency));
}

/**
 * Most currencies use 2 minor-unit decimals (USD, EUR, LRD).
 * Zero-decimal currencies (JPY, KRW, VND, …) use 1.
 *
 * `Intl.NumberFormat` knows the right `maximumFractionDigits` per
 * currency, but we still need to scale our integer-cents storage by the
 * correct factor before passing to the formatter.
 */
function minorUnitDivisor(currency: string): number {
  return ZERO_DECIMAL_CURRENCIES.has(currency.toUpperCase()) ? 1 : 100;
}

/**
 * The set of currencies where the smallest unit is the whole-currency
 * value. Sourced from the ISO-4217 zero-decimal list.
 */
const ZERO_DECIMAL_CURRENCIES = new Set<string>([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "ISK",
  "JPY",
  "KMF",
  "KRW",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

/**
 * Parse a money string input to integer minor-units.
 * Strips currency symbols and thousands separators; preserves a leading `-`.
 *
 * parseToCents("3.50")        → 350
 * parseToCents("1280.5")      → 128050
 * parseToCents("$1,280.50")   → 128050
 * parseToCents("-3.50")       → -350
 * parseToCents("abc")         → null
 *
 * Returns null if the input cannot be parsed as a finite number.
 *
 * Note: this defaults to a 2-decimal currency. Zero-decimal currencies
 * are rare in user-typed input; the wallet's amount input lives in USD
 * for v1.
 */
export function parseToCents(dollarString: string): number | null {
  const trimmed = dollarString.trim();
  if (!trimmed) return null;
  const cleaned = trimmed.replace(/[^0-9.-]/g, "");
  if (!cleaned) return null;
  const value = parseFloat(cleaned);
  if (!Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

/**
 * Convert minor-units back to a 2-decimal string for input fields.
 * Unlike `formatCents`, no thousands separators or currency glyphs.
 *
 * centsToInputValue(350)    → "3.50"
 * centsToInputValue(128050) → "1280.50"
 */
export function centsToInputValue(cents: number): string {
  return (cents / 100).toFixed(2);
}
