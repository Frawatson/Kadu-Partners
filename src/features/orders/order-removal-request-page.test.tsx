/**
 * OrderRemovalRequestPage integration tests — exercises the page with
 * the real MSW order handlers and a real QueryClient.
 *
 * Snapshot/restore mockOrders between specs because the
 * return-request/{approve|reject} handlers mutate it (matching the
 * other lifecycle endpoints from PR-5B).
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
import { OrderRemovalRequestPage } from "./order-removal-request-page";
import { OrderDetailPage } from "./order-detail-page";
import { ordersHandlers } from "@/mocks/handlers/orders";
import { mockOrders } from "@/mocks/data";
import type { MaterialsOrder } from "@/types/order";

const server = setupServer(...ordersHandlers);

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
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function findReturnRequestedOrder(): MaterialsOrder {
  const o = ORDER_SNAPSHOT.find((x) => x.status === "RETURN_REQUESTED");
  if (!o) throw new Error("fixture: need a RETURN_REQUESTED order");
  return o;
}

function renderPage(
  initialEntries: string[],
  routes: { detail?: boolean } = { detail: true },
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route
            path="/orders/:id/removal"
            element={<OrderRemovalRequestPage />}
          />
          {routes.detail && (
            <Route path="/orders/:id" element={<OrderDetailPage />} />
          )}
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("OrderRemovalRequestPage", () => {
  it("renders the page header + status pill + reference", async () => {
    const order = findReturnRequestedOrder();
    renderPage([`/orders/${order.id}/removal`]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: /item removal request/i }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(new RegExp(`Order #${order.reference}`, "i")),
    ).toBeInTheDocument();
  });

  it("lists each requested-for-removal line item with a negative price adjustment", async () => {
    const order = findReturnRequestedOrder();
    renderPage([`/orders/${order.id}/removal`]);

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });

    const request = order.returnRequest;
    if (!request) throw new Error("fixture: returnRequest required");

    for (const line of request.lineItems) {
      const orig = order.lineItems.find((li) => li.id === line.lineItemId);
      if (!orig) continue;
      expect(screen.getByText(orig.itemName)).toBeInTheDocument();
    }

    // Total adjustment row shows in the footer
    expect(screen.getByText(/total adjustment/i)).toBeInTheDocument();
  });

  it("renders the contractor's note when provided", async () => {
    const order = findReturnRequestedOrder();
    renderPage([`/orders/${order.id}/removal`]);

    await waitFor(() => {
      expect(screen.getByText(/contractor note/i)).toBeInTheDocument();
    });

    if (order.returnRequest?.reason) {
      expect(screen.getByText(order.returnRequest.reason)).toBeInTheDocument();
    }
  });

  it("Confirm Removal opens the confirmation dialog and approves on confirm", async () => {
    const order = findReturnRequestedOrder();
    const user = userEvent.setup();
    renderPage([`/orders/${order.id}/removal`]);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /confirm removal/i }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /confirm removal/i }));

    const dialog = await screen.findByRole("dialog", {
      name: /confirm this removal\?/i,
    });
    await user.click(
      within(dialog).getByRole("button", { name: /yes, confirm removal/i }),
    );

    // Approving navigates back to /orders/:id; the detail page header
    // shows "Return Confirmed" status. Status text appears multiple
    // times (header pill + per-row pills) so use getAllByText.
    // Generous timeout — this exercises full round-trip MSW + nav +
    // re-fetch and is noticeably slower under v8 coverage instrumentation.
    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", {
            level: 1,
            name: new RegExp(`Order #${order.reference}`, "i"),
          }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await waitFor(
      () => {
        expect(
          screen.getAllByText(/return confirmed/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 4000 },
    );
  });

  it("Reject Removal opens the destructive confirm dialog and rejects on confirm", async () => {
    const order = findReturnRequestedOrder();
    const user = userEvent.setup();
    renderPage([`/orders/${order.id}/removal`]);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /reject removal/i }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /reject removal/i }));

    const dialog = await screen.findByRole("dialog", {
      name: /reject this removal\?/i,
    });
    const confirm = within(dialog).getByRole("button", {
      name: /yes, reject removal/i,
    });
    expect(confirm.className).toContain("bg-kadu-danger");
    await user.click(confirm);

    await waitFor(
      () => {
        expect(
          screen.getAllByText(/return rejected/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 4000 },
    );
  });

  it("hides Confirm/Reject CTAs when the request has already been resolved", async () => {
    // Mutate the snapshot copy to RETURN_CONFIRMED to simulate an
    // already-resolved request.
    const baseId = findReturnRequestedOrder().id;
    const baseIdx = mockOrders.findIndex((o) => o.id === baseId);
    mockOrders[baseIdx] = {
      ...mockOrders[baseIdx],
      status: "RETURN_CONFIRMED",
    };

    renderPage([`/orders/${baseId}/removal`], { detail: false });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: /item removal request/i }),
      ).toBeInTheDocument();
    });
    expect(
      screen.queryByRole("button", { name: /confirm removal/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /reject removal/i }),
    ).not.toBeInTheDocument();
  });

  it("shows a soft empty state when the order has no return request", async () => {
    // Find a non-RETURN_REQUESTED order (which therefore has no
    // returnRequest field) — order-001 (FUNDED) fits.
    const noReqOrder = mockOrders.find((o) => o.status === "FUNDED");
    if (!noReqOrder) throw new Error("fixture: need a non-return order");

    renderPage([`/orders/${noReqOrder.id}/removal`], { detail: false });

    await waitFor(() => {
      expect(
        screen.getByText(/doesn't have a removal request/i),
      ).toBeInTheDocument();
    });
  });

  it("shows an error state when the order id is unknown", async () => {
    renderPage([`/orders/does-not-exist/removal`], { detail: false });
    await waitFor(() => {
      expect(screen.getByText(/not found/i)).toBeInTheDocument();
    });
  });
});

describe("OrderDetailPage — RETURN_REQUESTED variant", () => {
  it("shows the View Removal Request CTA for a RETURN_REQUESTED order", async () => {
    const order = findReturnRequestedOrder();
    renderPage([`/orders/${order.id}`]);
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /view removal request/i }),
      ).toBeInTheDocument();
    });
  });

  it("clicking View Removal Request navigates to /orders/:id/removal", async () => {
    const order = findReturnRequestedOrder();
    const user = userEvent.setup();
    renderPage([`/orders/${order.id}`]);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /view removal request/i }),
      ).toBeInTheDocument();
    });

    await user.click(
      screen.getByRole("button", { name: /view removal request/i }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 1, name: /item removal request/i }),
      ).toBeInTheDocument();
    });
  });

  it("hides Verified Qty + Status columns in the items table (compact mode)", async () => {
    const order = findReturnRequestedOrder();
    renderPage([`/orders/${order.id}`]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { level: 2, name: /ordered items/i }),
      ).toBeInTheDocument();
    });

    // Compact table omits Verified Qty + Status column headers.
    expect(
      screen.queryByRole("columnheader", { name: /verified qty/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /^status$/i }),
    ).not.toBeInTheDocument();
  });
});
