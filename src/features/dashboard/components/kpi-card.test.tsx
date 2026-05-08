import { render, screen } from "@testing-library/react";
import { Hourglass } from "lucide-react";
import { describe, expect, it } from "vitest";
import { KpiCard } from "./kpi-card";

describe("KpiCard", () => {
  it("renders title (uppercased via class), value, and sub-label", () => {
    render(
      <KpiCard
        icon={Hourglass}
        title="Pending Order"
        value="12"
        subLabel="Orders"
      />,
    );
    expect(screen.getByText("Pending Order")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Orders")).toBeInTheDocument();
  });

  it("renders without a sub-label when none is provided", () => {
    render(<KpiCard icon={Hourglass} title="Empty" value="0" />);
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.queryByText(/orders/i)).not.toBeInTheDocument();
  });

  it("applies the positive tone class to the sub-label", () => {
    render(
      <KpiCard
        icon={Hourglass}
        title="Revenue"
        value="$1,240"
        subLabel="+15%"
        subLabelTone="positive"
      />,
    );
    expect(screen.getByText("+15%")).toHaveClass("text-kadu-success");
  });

  it("applies the warning tone class to the sub-label", () => {
    render(
      <KpiCard
        icon={Hourglass}
        title="Low Stock"
        value="3"
        subLabel="Low Stock Alert!"
        subLabelTone="warning"
      />,
    );
    expect(screen.getByText("Low Stock Alert!")).toHaveClass("text-[#e97007]");
  });

  it("defaults the sub-label tone to muted", () => {
    render(
      <KpiCard
        icon={Hourglass}
        title="Rating"
        value="4.8"
        subLabel="43 Reviews"
      />,
    );
    expect(screen.getByText("43 Reviews")).toHaveClass("text-kadu-description");
  });
});
