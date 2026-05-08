import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { OrdersTabs, parseTab, tabToSlug } from "./orders-tabs";

describe("OrdersTabs", () => {
  it("renders all four tabs and marks the active one selected", () => {
    render(<OrdersTabs activeTab="ACTIVE" onChange={vi.fn()} />);
    const active = screen.getByRole("tab", { name: "Active" });
    const completed = screen.getByRole("tab", { name: "Picked up" });
    const returns = screen.getByRole("tab", { name: "Returns" });
    const cancelled = screen.getByRole("tab", { name: "Cancelled" });
    expect(active).toHaveAttribute("aria-selected", "true");
    expect(completed).toHaveAttribute("aria-selected", "false");
    expect(returns).toHaveAttribute("aria-selected", "false");
    expect(cancelled).toHaveAttribute("aria-selected", "false");
  });

  it("calls onChange with the right tab id when clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<OrdersTabs activeTab="ACTIVE" onChange={onChange} />);
    await user.click(screen.getByRole("tab", { name: "Returns" }));
    expect(onChange).toHaveBeenCalledWith("RETURNS");
  });

  it("places only the active tab in the keyboard tab order", () => {
    render(<OrdersTabs activeTab="COMPLETED" onChange={vi.fn()} />);
    expect(screen.getByRole("tab", { name: "Picked up" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    expect(screen.getByRole("tab", { name: "Active" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });
});

describe("parseTab", () => {
  it("accepts UPPERCASE enum names", () => {
    expect(parseTab("ACTIVE")).toBe("ACTIVE");
    expect(parseTab("COMPLETED")).toBe("COMPLETED");
    expect(parseTab("RETURNS")).toBe("RETURNS");
    expect(parseTab("CANCELLED")).toBe("CANCELLED");
  });

  it("accepts lowercase / slug forms", () => {
    expect(parseTab("active")).toBe("ACTIVE");
    expect(parseTab("picked-up")).toBe("COMPLETED");
    expect(parseTab("returns")).toBe("RETURNS");
    expect(parseTab("cancelled")).toBe("CANCELLED");
  });

  it("defaults to ACTIVE for unknown / null / empty input", () => {
    expect(parseTab(null)).toBe("ACTIVE");
    expect(parseTab(undefined)).toBe("ACTIVE");
    expect(parseTab("")).toBe("ACTIVE");
    expect(parseTab("garbage")).toBe("ACTIVE");
  });
});

describe("tabToSlug", () => {
  it("round-trips with parseTab", () => {
    const tabs = ["ACTIVE", "COMPLETED", "RETURNS", "CANCELLED"] as const;
    for (const t of tabs) {
      expect(parseTab(tabToSlug(t))).toBe(t);
    }
  });
});
