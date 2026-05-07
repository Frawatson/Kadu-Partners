import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  cn,
  formatDate,
  formatDateTime,
  formatDisplayId,
  getInitials,
  timeAgo,
  truncate,
} from "./utils";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("foo", "bar")).toBe("foo bar");
  });

  it("ignores falsy values", () => {
    expect(cn("foo", null, undefined, false, "bar")).toBe("foo bar");
  });

  it("dedupes conflicting Tailwind utilities (last wins)", () => {
    expect(cn("p-2", "p-4")).toBe("p-4");
  });
});

describe("formatDisplayId", () => {
  it("returns first 8 chars uppercase", () => {
    expect(formatDisplayId("abcdef12-3456-7890-1234-567890abcdef")).toBe(
      "ABCDEF12",
    );
  });

  it("handles input shorter than 8 chars", () => {
    expect(formatDisplayId("short")).toBe("SHORT");
  });

  it("handles empty input", () => {
    expect(formatDisplayId("")).toBe("");
  });
});

describe("getInitials", () => {
  it("returns ? for empty string", () => {
    expect(getInitials("")).toBe("?");
  });

  it("returns ? for whitespace-only string (regression)", () => {
    // Pre-fix this would crash on parts[0][0].toUpperCase().
    expect(getInitials("   ")).toBe("?");
  });

  it("returns ? for null/undefined when type-cast", () => {
    expect(getInitials(null as unknown as string)).toBe("?");
    expect(getInitials(undefined as unknown as string)).toBe("?");
  });

  it("returns the first letter for a single name", () => {
    expect(getInitials("John")).toBe("J");
    expect(getInitials("alice")).toBe("A");
  });

  it("returns first + last initials for multiple names", () => {
    expect(getInitials("John Doe")).toBe("JD");
    // Three+ names: first + last (skip the middle)
    expect(getInitials("John Smith Doe")).toBe("JD");
  });

  it("collapses extra whitespace", () => {
    expect(getInitials("  John   Doe  ")).toBe("JD");
  });
});

describe("timeAgo", () => {
  beforeAll(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-07T12:00:00Z"));
  });

  afterAll(() => {
    vi.useRealTimers();
  });

  it("returns 'Just now' for under a minute", () => {
    expect(timeAgo(new Date(Date.now() - 30_000))).toBe("Just now");
  });

  it("returns minutes for under an hour", () => {
    expect(timeAgo(new Date(Date.now() - 5 * 60_000))).toBe("5m ago");
  });

  it("returns hours for under a day", () => {
    expect(timeAgo(new Date(Date.now() - 3 * 60 * 60_000))).toBe("3h ago");
  });

  it("returns days for under a month", () => {
    expect(timeAgo(new Date(Date.now() - 5 * 24 * 60 * 60_000))).toBe("5d ago");
  });

  it("returns months for older", () => {
    expect(timeAgo(new Date(Date.now() - 90 * 24 * 60 * 60_000))).toBe(
      "3mo ago",
    );
  });

  it("accepts an ISO string input", () => {
    expect(timeAgo("2026-05-07T11:55:00Z")).toBe("5m ago");
  });
});

describe("formatDateTime", () => {
  it("returns a non-empty string containing the year", () => {
    // The exact format depends on the runtime's locale data and timezone.
    // We only assert that the year and month are present so the test is
    // stable across CI / dev TZs.
    const result = formatDateTime("2026-04-18T12:00:00Z");
    expect(result).toMatch(/2026/);
    expect(result).toMatch(/Apr/);
  });
});

describe("formatDate", () => {
  it("returns a string containing the year and month", () => {
    const result = formatDate("2026-04-18T12:00:00Z");
    expect(result).toMatch(/2026/);
    expect(result).toMatch(/Apr/);
  });
});

describe("truncate", () => {
  it("returns text unchanged when within the limit", () => {
    expect(truncate("hello", 10)).toBe("hello");
    expect(truncate("hello", 5)).toBe("hello");
  });

  it("truncates with an ellipsis when over the limit", () => {
    expect(truncate("hello world", 5)).toBe("hello…");
  });

  it("trims trailing whitespace before the ellipsis", () => {
    // slice(0, 6) = "hello "; trimEnd() = "hello"; + "…" = "hello…"
    expect(truncate("hello world", 6)).toBe("hello…");
  });

  it("handles an empty string", () => {
    expect(truncate("", 5)).toBe("");
  });
});
