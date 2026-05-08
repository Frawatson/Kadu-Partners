import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { MaterialsOrder } from "@/types/order";
import { RecentOrdersTable } from "./recent-orders-table";

function makeOrder(overrides: Partial<MaterialsOrder> = {}): MaterialsOrder {
  return {
    id: "order-001",
    reference: "MAT-2026-0042",
    jobReference: "JOB-1234",
    jobType: "Plumbing Repair",
    contractor: {
      id: "c-001",
      name: "James K.",
      phone: "+231770005678",
    },
    lineItems: [
      {
        id: "li-001",
        itemId: "item-001",
        itemName: "PVC Pipe",
        quantity: 3,
        unitPrice: 350,
      },
    ],
    baseTotal: 1050,
    status: "READY_FOR_PICKUP",
    statusHistory: [],
    locationId: "loc-001",
    createdAt: "2026-04-21T09:00:00Z",
    updatedAt: "2026-04-21T09:00:00Z",
    ...overrides,
  };
}

function renderWithRouter(ui: React.ReactElement) {
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe("RecentOrdersTable", () => {
  it("renders the empty state when there are no orders", () => {
    renderWithRouter(<RecentOrdersTable orders={[]} />);
    expect(screen.getByText("No Orders!")).toBeInTheDocument();
    // View All is hidden in the empty state.
    expect(
      screen.queryByRole("button", { name: "View All" }),
    ).not.toBeInTheDocument();
  });

  it("renders one row per order with reference, total, and status", () => {
    const orders = [makeOrder()];
    renderWithRouter(<RecentOrdersTable orders={orders} />);
    expect(screen.getByText("MAT-2026-0042")).toBeInTheDocument();
    expect(screen.getByText("$10.50")).toBeInTheDocument();
    expect(screen.getByText("Ready for Pickup")).toBeInTheDocument();
  });

  it("collapses multi-line-item orders into '<first> ×<qty> +N more'", () => {
    const order = makeOrder({
      lineItems: [
        { id: "li-1", itemId: "i-1", itemName: "PVC Pipe", quantity: 3, unitPrice: 350 },
        { id: "li-2", itemId: "i-2", itemName: "Cement", quantity: 1, unitPrice: 800 },
        { id: "li-3", itemId: "i-3", itemName: "Tape", quantity: 2, unitPrice: 150 },
      ],
    });
    renderWithRouter(<RecentOrdersTable orders={[order]} />);
    expect(screen.getByText("PVC Pipe ×3 +2 more")).toBeInTheDocument();
  });

  it("shows just '<name> ×<qty>' when there's only one line item", () => {
    renderWithRouter(<RecentOrdersTable orders={[makeOrder()]} />);
    expect(screen.getByText("PVC Pipe ×3")).toBeInTheDocument();
    expect(screen.queryByText(/more/)).not.toBeInTheDocument();
  });

  it("renders the contractor's initials in the avatar", () => {
    renderWithRouter(<RecentOrdersTable orders={[makeOrder()]} />);
    // James K. → JK
    expect(screen.getByText("JK")).toBeInTheDocument();
  });

  it("calls onViewAll when the button is clicked", async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    renderWithRouter(
      <RecentOrdersTable orders={[makeOrder()]} onViewAll={handle} />,
    );
    await user.click(screen.getByRole("button", { name: "View All" }));
    expect(handle).toHaveBeenCalledTimes(1);
  });
});
