/**
 * Order Detail integration tests — covers the lifecycle CTAs +
 * confirm/cancel/pickup dialog flows. Uses the real MSW order
 * handlers to round-trip mutations.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { setupServer } from "msw/node";
import { OrderDetailPage } from "./order-detail-page";
import { ordersHandlers } from "@/mocks/handlers/orders";
import { mockOrders } from "@/mocks/data";
import type { MaterialsOrder } from "@/types/order";

const server = setupServer(...ordersHandlers);

// MSW lifecycle handlers (confirm-items / cancel / confirm-pickup)
// mutate mockOrders so that subsequent GETs reflect the new status
// within a session. Snapshot + restore between tests so each spec
// starts from the canonical fixture.
const ORDER_SNAPSHOT: MaterialsOrder[] = JSON.parse(
  JSON.stringify(mockOrders),
) as MaterialsOrder[];

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockOrders.length = 0;
  for (const o of ORDER_SNAPSHOT) {
    mockOrders.push(JSON.parse(JSON.stringify(o)) as MaterialsOrder);
  }
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => server.close());

function renderDetail(orderId: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/orders/${orderId}`]}>
        <Routes>
          <Route path="/orders/:id" element={<OrderDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("OrderDetailPage", () => {
  it("renders header + contractor info + financial summary + items table", async () => {
    const order = mockOrders.find((o) => o.status === "FUNDED");
    if (!order) throw new Error("fixture: need a FUNDED order");
    renderDetail(order.id);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          level: 1,
          name: new RegExp(order.reference, "i"),
        }),
      ).toBeInTheDocument();
    });

    // Contractor card
    expect(screen.getByText(/contractor information/i)).toBeInTheDocument();
    expect(screen.getByText(order.contractor.name)).toBeInTheDocument();

    // Financial card
    expect(screen.getByText(/financial summary/i)).toBeInTheDocument();
    expect(screen.getAllByText(/\$/).length).toBeGreaterThan(0);

    // Items table
    expect(screen.getByText(/ordered items/i)).toBeInTheDocument();
    for (const li of order.lineItems) {
      expect(screen.getByText(li.itemName)).toBeInTheDocument();
    }
  });

  it("clicking 'Confirm All Items' opens the confirm dialog", async () => {
    const order = mockOrders.find((o) => o.status === "FUNDED");
    if (!order) throw new Error("fixture: need a FUNDED order");
    const user = userEvent.setup();
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /confirm all items/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("dialog", {
          name: /are you sure you want to confirm order items/i,
        }),
      ).toBeInTheDocument();
    });
  });

  it("submitting Confirm Items advances the order to PREPARING", async () => {
    const order = mockOrders.find((o) => o.status === "FUNDED");
    if (!order) throw new Error("fixture: need a FUNDED order");
    const user = userEvent.setup();
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /confirm all items/i }));

    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", { name: "Confirm" });
    await user.click(confirm);

    // After mutation, the dialog should close and the status pill should
    // update to "Preparing".
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      // Multiple "Preparing" pills appear (one per row + the header).
      expect(screen.getAllByText(/preparing/i).length).toBeGreaterThan(0);
    });
  });

  it("cancel-order dialog requires explicit confirmation", async () => {
    const order = mockOrders.find((o) => o.status === "FUNDED");
    if (!order) throw new Error("fixture: need a FUNDED order");
    const user = userEvent.setup();
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /cancel order/i }));

    const dialog = await screen.findByRole("dialog", {
      name: /cancel this order\?/i,
    });
    expect(dialog).toBeInTheDocument();

    // The destructive confirm shows the danger color.
    const confirm = within(dialog).getByRole("button", {
      name: /yes, cancel order/i,
    });
    expect(confirm.className).toContain("bg-kadu-danger");

    // Dismiss with "Keep order".
    await user.click(within(dialog).getByRole("button", { name: /keep order/i }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("READY_FOR_PICKUP order shows a Confirm Pickup CTA + opens the pickup dialog", async () => {
    const order = mockOrders.find((o) => o.status === "READY_FOR_PICKUP");
    if (!order) throw new Error("fixture: need a READY_FOR_PICKUP order");
    const user = userEvent.setup();
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /confirm pickup/i }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/scan qr code/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/manual entry code/i)).toBeInTheDocument();
    if (order.pickupCode) {
      expect(within(dialog).getByText(order.pickupCode)).toBeInTheDocument();
    }
  });

  it("Mark as Picked Up swaps the dialog into the success state", async () => {
    const order = mockOrders.find((o) => o.status === "READY_FOR_PICKUP");
    if (!order) throw new Error("fixture: need a READY_FOR_PICKUP order");
    const user = userEvent.setup();
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /confirm pickup/i }));
    const dialog = await screen.findByRole("dialog");

    await user.click(
      within(dialog).getByRole("button", { name: /mark as picked up/i }),
    );

    await waitFor(() => {
      expect(
        within(screen.getByRole("dialog")).getByRole("heading", {
          name: /pickup confirmed/i,
        }),
      ).toBeInTheDocument();
    });
  });

  it("PICKED_UP order shows neither Confirm Items nor Confirm Pickup CTAs", async () => {
    const order = mockOrders.find((o) => o.status === "PICKED_UP");
    if (!order) throw new Error("fixture: need a PICKED_UP order");
    renderDetail(order.id);

    await waitFor(() =>
      expect(screen.getByText(/ordered items/i)).toBeInTheDocument(),
    );

    expect(
      screen.queryByRole("button", { name: /confirm items available/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /confirm pickup/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^cancel order$/i }),
    ).not.toBeInTheDocument();
  });

  it("renders an error message when the order is not found", async () => {
    renderDetail("does-not-exist");
    await waitFor(() => {
      expect(screen.getByText(/not found/i)).toBeInTheDocument();
    });
  });
});
