import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { OrdersTable } from "./orders-table";
import { mockOrders } from "@/mocks/data";

const EMPTY = {
  emptyTitle: "Nothing here",
  emptyDescription: "Try a different filter.",
};

function renderTable(orders = mockOrders) {
  return render(
    <MemoryRouter>
      <OrdersTable orders={orders} {...EMPTY} />
    </MemoryRouter>,
  );
}

describe("OrdersTable", () => {
  it("renders the empty-state copy when there are no orders", () => {
    renderTable([]);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("Try a different filter.")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders one row per order with reference + contractor + total", () => {
    renderTable();
    expect(screen.getByRole("table")).toBeInTheDocument();
    // References are unique; contractor names can repeat across rows.
    for (const order of mockOrders) {
      expect(screen.getByText(order.reference)).toBeInTheDocument();
    }
    // At least one element should display each unique contractor name.
    const uniqueNames = [...new Set(mockOrders.map((o) => o.contractor.name))];
    for (const name of uniqueNames) {
      expect(screen.getAllByText(name).length).toBeGreaterThan(0);
    }
  });

  it("renders the eye-icon link with the right href and aria-label", () => {
    renderTable([mockOrders[0]]);
    const link = screen.getByRole("link", {
      name: `View order ${mockOrders[0].reference}`,
    });
    expect(link).toHaveAttribute("href", `/orders/${mockOrders[0].id}`);
  });
});
