/**
 * Orders page integration tests — exercises the page with the real
 * MSW handlers + a real QueryClient. We don't reach into useSearchParams
 * directly; we drive state via the DOM (clicking tabs, typing in search).
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { setupServer } from "msw/node";
import { OrdersPage } from "./orders-page";
import { ordersHandlers } from "@/mocks/handlers/orders";
import { mockOrders } from "@/mocks/data";

const server = setupServer(...ordersHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage(initialEntries: string[] = ["/orders"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/orders" element={<OrdersPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("OrdersPage", () => {
  it("renders the title, subtitle, and Active tab selected by default", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Orders" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/confirm availability, prepare the order/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Active" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });

  it("loads the active tab's orders from the API", async () => {
    renderPage();
    // Active = orders with statuses NEW/FUNDED/CONFIRMED/PREPARING/READY_FOR_PICKUP.
    const expectedActive = mockOrders.filter((o) =>
      ["NEW", "FUNDED", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP"].includes(
        o.status,
      ),
    );
    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
    for (const o of expectedActive) {
      expect(screen.getByText(o.reference)).toBeInTheDocument();
    }
  });

  it("switches to the Picked-up tab and shows only PICKED_UP orders", async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    await user.click(screen.getByRole("tab", { name: "Picked up" }));

    await waitFor(() => {
      const table = screen.getByRole("table");
      const refs = mockOrders
        .filter((o) => o.status === "PICKED_UP")
        .map((o) => o.reference);
      for (const ref of refs) {
        expect(within(table).getByText(ref)).toBeInTheDocument();
      }
    });

    // An ACTIVE-only order should NOT be in the picked-up table.
    const activeOnly = mockOrders.find(
      (o) => o.status === "FUNDED" || o.status === "READY_FOR_PICKUP",
    );
    if (activeOnly) {
      expect(screen.queryByText(activeOnly.reference)).not.toBeInTheDocument();
    }
  });

  it("filters rows client-side via the search input", async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    const search = screen.getByLabelText(/search orders/i);
    // Search for a contractor name that should match exactly one row.
    await user.type(search, "Moses");

    await waitFor(() => {
      // Only the Moses T. order remains visible (or no rows if not in
      // active tab — the test fixture has it in READY_FOR_PICKUP which
      // IS active).
      const visibleRefs = mockOrders
        .filter(
          (o) =>
            o.contractor.name.toLowerCase().includes("moses") &&
            ["NEW", "FUNDED", "CONFIRMED", "PREPARING", "READY_FOR_PICKUP"].includes(
              o.status,
            ),
        )
        .map((o) => o.reference);
      for (const ref of visibleRefs) {
        expect(screen.getByText(ref)).toBeInTheDocument();
      }
    });
  });

  it("shows a 'no matching orders' empty state when search has no results", async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    const search = screen.getByLabelText(/search orders/i);
    await user.type(search, "no-such-contractor-xxx");

    await waitFor(() => {
      expect(screen.getByText(/no matching orders/i)).toBeInTheDocument();
    });
  });

  it("respects ?tab=cancelled in the URL on initial load", async () => {
    renderPage(["/orders?tab=cancelled"]);
    expect(screen.getByRole("tab", { name: "Cancelled" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});
