import { describe, expect, it } from "vitest";
import {
  DEFAULT_PASSWORD_RULES,
  evaluatePassword,
  type PasswordRule,
} from "./password-strength-meter";

describe("evaluatePassword (default rules)", () => {
  it("scores zero for an empty password", () => {
    const result = evaluatePassword("");
    expect(result.score).toBe(0);
    expect(result.label).toBe("Too weak");
    expect(result.filledBars).toBe(0);
    expect(result.isValid).toBe(false);
    expect(result.passedIds.size).toBe(0);
  });

  it("scores 1 for a single-rule pass (only lowercase)", () => {
    const result = evaluatePassword("a");
    expect(result.score).toBe(1);
    expect(result.label).toBe("Weak");
    expect(result.filledBars).toBe(1);
    expect(result.passedIds.has("lowercase")).toBe(true);
  });

  it("scores 2 for two rules (12 digits → length + number)", () => {
    const result = evaluatePassword("123456789012");
    expect(result.score).toBe(2);
    expect(result.label).toBe("Weak");
    expect(result.filledBars).toBe(1);
    expect(result.passedIds.has("length")).toBe(true);
    expect(result.passedIds.has("number")).toBe(true);
  });

  it("scores 3 for three rules → 'Good' / 2 bars", () => {
    // 12 chars + lowercase + number; missing uppercase + special
    const result = evaluatePassword("password1234");
    expect(result.score).toBe(3);
    expect(result.label).toBe("Good");
    expect(result.filledBars).toBe(2);
  });

  it("scores 4 for four rules → still 'Good' / 2 bars", () => {
    // 12 chars + lowercase + uppercase + number; missing special
    const result = evaluatePassword("Password1234");
    expect(result.score).toBe(4);
    expect(result.label).toBe("Good");
    expect(result.filledBars).toBe(2);
  });

  it("scores 5 for all rules → 'Strong' / 3 bars / valid", () => {
    const result = evaluatePassword("Password!1234");
    expect(result.score).toBe(5);
    expect(result.label).toBe("Strong");
    expect(result.filledBars).toBe(3);
    expect(result.isValid).toBe(true);
  });

  it("11 chars never reaches the length rule", () => {
    const result = evaluatePassword("Abc!1234567"); // 11 chars
    expect(result.passedIds.has("length")).toBe(false);
    // lowercase + uppercase + special + number = 4
    expect(result.score).toBe(4);
  });

  it("treats whitespace as a special character", () => {
    const result = evaluatePassword("Password 1234"); // space = non-alphanumeric
    expect(result.passedIds.has("special")).toBe(true);
    expect(result.score).toBe(5);
    expect(result.isValid).toBe(true);
  });

  it("does not double-count: every rule has a unique id", () => {
    const ids = DEFAULT_PASSWORD_RULES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("evaluatePassword (custom rules)", () => {
  const minimalRules: PasswordRule[] = [
    { id: "any-char", label: "Has at least one char", test: (p) => p.length >= 1 },
    { id: "two-chars", label: "Has at least two chars", test: (p) => p.length >= 2 },
  ];

  it("uses the supplied rule set", () => {
    expect(evaluatePassword("a", minimalRules).score).toBe(1);
    expect(evaluatePassword("ab", minimalRules).score).toBe(2);
    expect(evaluatePassword("ab", minimalRules).isValid).toBe(true);
  });

  it("'Strong' label triggers only when score === total rules", () => {
    expect(evaluatePassword("ab", minimalRules).label).toBe("Strong");
    // 1 of 2 = 50% → "Weak" by the score-based mapping
    expect(evaluatePassword("a", minimalRules).label).toBe("Weak");
  });
});
