import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StockStatusBadge } from "./stock-status-badge";

describe("StockStatusBadge", () => {
  it("renders Active for IN_STOCK", () => {
    render(<StockStatusBadge status="IN_STOCK" />);
    const badge = screen.getByText("Active");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("text-[#1f7a3a]");
  });

  it("renders Low for LOW_STOCK", () => {
    render(<StockStatusBadge status="LOW_STOCK" />);
    const badge = screen.getByText("Low");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("text-[#a06a04]");
  });

  it("renders Out for OUT_OF_STOCK", () => {
    render(<StockStatusBadge status="OUT_OF_STOCK" />);
    const badge = screen.getByText("Out");
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain("text-[#a31818]");
  });
});
