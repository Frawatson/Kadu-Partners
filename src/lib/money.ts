/**
 * Money utilities.
 *
 * ALL monetary values in this codebase are integer cents (USD).
 * $3.50 = 350.  $1,280.50 = 128050.
 * Never use floats for money — use these helpers for all display formatting.
 */

/**
 * Format integer cents as a USD currency string.
 * formatCents(350)    → "$3.50"
 * formatCents(128050) → "$1,280.50"
 * formatCents(0)      → "$0.00"
 */
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Parse a dollar string input to integer cents.
 * parseToCents("3.50")   → 350
 * parseToCents("1280.5") → 128050
 * Returns NaN if the input is not a valid number.
 */
export function parseToCents(dollarString: string): number {
  const value = parseFloat(dollarString.replace(/[^0-9.]/g, ""));
  if (isNaN(value)) return NaN;
  return Math.round(value * 100);
}

/**
 * Convert cents to a dollar string for input fields.
 * centsToInputValue(350)    → "3.50"
 * centsToInputValue(128050) → "1280.50"
 */
export function centsToInputValue(cents: number): string {
  return (cents / 100).toFixed(2);
}
