import { describe, it, expect } from "vitest";
import { centsToInputValue, formatCents, parseToCents } from "./money";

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
