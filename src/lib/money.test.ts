import { describe, it, expect } from "vitest";
import {
  centsToInputValue,
  formatCents,
  localeForCountry,
  parseToCents,
} from "./money";

describe("formatCents", () => {
  it("formats zero", () => {
    expect(formatCents(0)).toBe("$0.00");
  });

  it("formats whole dollars", () => {
    expect(formatCents(100)).toBe("$1.00");
  });

  it("formats sub-dollar amounts", () => {
    expect(formatCents(350)).toBe("$3.50");
    expect(formatCents(99)).toBe("$0.99");
    expect(formatCents(1)).toBe("$0.01");
  });

  it("inserts thousands separators above $1k", () => {
    expect(formatCents(128050)).toBe("$1,280.50");
    expect(formatCents(99999999)).toBe("$999,999.99");
  });

  it("formats negative amounts", () => {
    expect(formatCents(-350)).toBe("-$3.50");
  });

  it("defaults to USD when no currency is passed", () => {
    expect(formatCents(350)).toBe("$3.50");
    expect(formatCents(350, undefined)).toBe("$3.50");
  });

  it("formats USD explicitly", () => {
    expect(formatCents(350, "USD")).toBe("$3.50");
    expect(formatCents(128050, "USD", "en-US")).toBe("$1,280.50");
  });

  it("formats LRD with the en-LR locale", () => {
    // The exact glyph LRD picks varies across ICU versions / engines
    // (some show "LRD", others "L$" or "$"). Assert the formatter
    // doesn't throw, divides by 100, and emits the digits + decimal.
    const out = formatCents(123450, "LRD", "en-LR");
    expect(out).toMatch(/1,234\.50/);
  });

  it("treats zero-decimal currencies (JPY) as whole units", () => {
    // 1234 JPY minor-units = ¥1,234 (no decimal). The helper divides by
    // 1 (not 100) for zero-decimal currencies.
    const out = formatCents(1234, "JPY", "en-US");
    expect(out).toContain("1,234");
    expect(out).not.toContain(".00");
  });

  it("zero amount honours the currency's decimal precision", () => {
    expect(formatCents(0, "USD")).toBe("$0.00");
    expect(formatCents(0, "JPY", "en-US")).not.toContain(".00");
  });
});

describe("localeForCountry", () => {
  it("maps Liberia to en-LR", () => {
    expect(localeForCountry("LR")).toBe("en-LR");
    expect(localeForCountry("Liberia")).toBe("en-LR");
    expect(localeForCountry("liberia")).toBe("en-LR");
  });

  it("maps US variants to en-US", () => {
    expect(localeForCountry("US")).toBe("en-US");
    expect(localeForCountry("USA")).toBe("en-US");
    expect(localeForCountry("United States")).toBe("en-US");
  });

  it("falls back to en-US for unknown / missing input", () => {
    expect(localeForCountry()).toBe("en-US");
    expect(localeForCountry("")).toBe("en-US");
    expect(localeForCountry("Atlantis")).toBe("en-US");
  });
});

describe("parseToCents", () => {
  it("parses plain decimals", () => {
    expect(parseToCents("3.50")).toBe(350);
    expect(parseToCents("0.99")).toBe(99);
  });

  it("parses zero and zero-decimal", () => {
    expect(parseToCents("0")).toBe(0);
    expect(parseToCents("0.00")).toBe(0);
  });

  it("rounds to the nearest cent", () => {
    // 1280.5 * 100 = 128050 (no rounding needed)
    expect(parseToCents("1280.5")).toBe(128050);
    // 3.456 * 100 = 345.6 → rounds to 346
    expect(parseToCents("3.456")).toBe(346);
  });

  it("strips currency symbols and thousands separators", () => {
    expect(parseToCents("$3.50")).toBe(350);
    expect(parseToCents("1,280.50")).toBe(128050);
    expect(parseToCents("$ 1,280.50")).toBe(128050);
  });

  it("preserves a leading minus sign", () => {
    expect(parseToCents("-3.50")).toBe(-350);
    expect(parseToCents("-$3.50")).toBe(-350);
  });

  it("handles large values", () => {
    expect(parseToCents("999999.99")).toBe(99999999);
  });

  it("returns null for unparseable input", () => {
    expect(parseToCents("abc")).toBeNull();
    expect(parseToCents("")).toBeNull();
    expect(parseToCents("   ")).toBeNull();
    // After stripping, only "." is left → parseFloat is NaN.
    expect(parseToCents(".")).toBeNull();
    expect(parseToCents("$")).toBeNull();
  });
});

describe("centsToInputValue", () => {
  it("converts to a fixed-2 string without thousands separators", () => {
    expect(centsToInputValue(0)).toBe("0.00");
    expect(centsToInputValue(350)).toBe("3.50");
    expect(centsToInputValue(128050)).toBe("1280.50");
  });

  it("preserves negatives", () => {
    expect(centsToInputValue(-350)).toBe("-3.50");
  });
});
