import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RevenuePoint } from "@/mocks/handlers/dashboard";

// Recharts depends on layout dimensions (ResizeObserver, ResponsiveContainer)
// that jsdom doesn't provide cleanly. Stub the chart primitives we use so
// tests focus on the wrapper logic (range toggle, total, empty state).
vi.mock("recharts", () => {
  const PassThrough = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  );
  const LineChartStub = ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="line-chart">{children}</div>
  );
  return {
    Line: () => null,
    LineChart: LineChartStub,
    ResponsiveContainer: PassThrough,
    Tooltip: () => null,
    XAxis: () => null,
    YAxis: () => null,
  };
});

import { RevenueTrendCard } from "./revenue-trend-card";

const POINTS: RevenuePoint[] = [
  { date: "2026-04-28", value: 80000 },
  { date: "2026-04-29", value: 95000 },
  { date: "2026-04-30", value: 100000 },
];

describe("RevenueTrendCard", () => {
  it("renders the header + range toggle + total + chart", () => {
    render(
      <RevenueTrendCard range="7d" points={POINTS} onRangeChange={() => {}} />,
    );
    expect(
      screen.getByRole("heading", { name: "Revenue Trend" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "7 Days" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "30 Days" })).toBeInTheDocument();
    // 80000 + 95000 + 100000 = 275000 cents = $2,750.00
    expect(screen.getByText("$2,750.00")).toBeInTheDocument();
    // Sub-label reflects the current range.
    expect(screen.getByText("Last 7 days")).toBeInTheDocument();
    expect(screen.getByTestId("line-chart")).toBeInTheDocument();
  });

  it("marks the active range button via aria-pressed", () => {
    render(
      <RevenueTrendCard range="30d" points={POINTS} onRangeChange={() => {}} />,
    );
    expect(
      screen.getByRole("button", { name: "30 Days" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: "7 Days" }),
    ).toHaveAttribute("aria-pressed", "false");
    // The sub-label switches with the range.
    expect(screen.getByText("Last 30 days")).toBeInTheDocument();
  });

  it("fires onRangeChange when a different range is selected", async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(
      <RevenueTrendCard range="7d" points={POINTS} onRangeChange={handle} />,
    );
    await user.click(screen.getByRole("button", { name: "30 Days" }));
    expect(handle).toHaveBeenCalledWith("30d");
  });

  it("renders the empty state instead of the chart when points is empty", () => {
    render(
      <RevenueTrendCard range="7d" points={[]} onRangeChange={() => {}} />,
    );
    expect(screen.getByText("No Revenue Trends!")).toBeInTheDocument();
    // No total rendered (no chart either).
    expect(screen.queryByTestId("line-chart")).not.toBeInTheDocument();
  });
});
