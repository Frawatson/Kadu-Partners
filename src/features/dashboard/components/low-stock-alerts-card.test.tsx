import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LowStockAlertsCard } from "./low-stock-alerts-card";
import type { LowStockAlert } from "@/mocks/handlers/dashboard";

const ALERTS: LowStockAlert[] = [
  { itemId: "lsa-001", name: "Premium Cement", quantityRemaining: 2 },
  { itemId: "lsa-002", name: "Eco-Friendly Paint", quantityRemaining: 4 },
];

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("LowStockAlertsCard", () => {
  it("renders the empty state when there are no alerts", () => {
    renderWithRouter(<LowStockAlertsCard alerts={[]} />);
    expect(screen.getByText("No Alerts for now!")).toBeInTheDocument();
  });

  it("renders one row per alert with the 'Only N left' copy", () => {
    renderWithRouter(<LowStockAlertsCard alerts={ALERTS} />);
    expect(screen.getByText("Premium Cement")).toBeInTheDocument();
    expect(screen.getByText("Only 2 left")).toBeInTheDocument();
    expect(screen.getByText("Eco-Friendly Paint")).toBeInTheDocument();
    expect(screen.getByText("Only 4 left")).toBeInTheDocument();
  });

  it("renders one Update button per alert with an item-specific aria-label", () => {
    renderWithRouter(<LowStockAlertsCard alerts={ALERTS} />);
    expect(
      screen.getByRole("button", {
        name: "Update stock for Premium Cement",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: "Update stock for Eco-Friendly Paint",
      }),
    ).toBeInTheDocument();
  });

  it("fires onUpdateItem with the alert payload when the button is clicked", async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    renderWithRouter(
      <LowStockAlertsCard alerts={ALERTS} onUpdateItem={handle} />,
    );
    await user.click(
      screen.getByRole("button", { name: "Update stock for Premium Cement" }),
    );
    expect(handle).toHaveBeenCalledTimes(1);
    expect(handle).toHaveBeenCalledWith(ALERTS[0]);
  });
});
