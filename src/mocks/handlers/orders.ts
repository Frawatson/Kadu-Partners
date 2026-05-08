/**
 * Orders handlers — list (with status tab filtering), detail, and the
 * pickup / return-request lifecycle endpoints.
 *
 * Phase 5 (Orders) is the primary consumer.
 *
 * NOTE(backend-shape): paths and the body of the lifecycle POSTs are
 * guesses; reconcile with the real OpenAPI.
 */

import { http, delay } from "msw";
import type { MaterialsOrder, OrderStatus } from "@/types/order";
import { ACTIVE_STATUSES } from "@/types/order";
import { mockOrders } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";

type TabFilter = "ACTIVE" | "COMPLETED" | "RETURNS" | "CANCELLED";

const FILTER_TO_STATUSES: Record<TabFilter, OrderStatus[]> = {
  ACTIVE: ACTIVE_STATUSES,
  COMPLETED: ["PICKED_UP"],
  RETURNS: ["RETURN_REQUESTED", "RETURN_CONFIRMED", "RETURN_REJECTED"],
  CANCELLED: ["CANCELLED"],
};

function isTabFilter(value: string): value is TabFilter {
  return value === "ACTIVE" || value === "COMPLETED" || value === "RETURNS" || value === "CANCELLED";
}

function findOrder(id: string): MaterialsOrder | undefined {
  return mockOrders.find((o) => o.id === id);
}

function appendStatus(order: MaterialsOrder, next: OrderStatus): MaterialsOrder {
  const now = new Date().toISOString();
  return {
    ...order,
    status: next,
    statusHistory: [...order.statusHistory, { status: next, timestamp: now }],
    updatedAt: now,
  };
}

export const ordersHandlers = [
  // List with optional ?status=ACTIVE|COMPLETED|RETURNS|CANCELLED
  http.get("/api/v1/orders", async ({ request }) => {
    await delay(200);
    const url = new URL(request.url);
    const filter = url.searchParams.get("status");

    let items = mockOrders;
    if (filter !== null && filter !== "") {
      if (!isTabFilter(filter)) {
        return envelopeError({
          code: "INVALID_FILTER",
          message: `Unknown status filter: ${filter}`,
          status: 400,
        });
      }
      const allowed = new Set<OrderStatus>(FILTER_TO_STATUSES[filter]);
      items = mockOrders.filter((o) => allowed.has(o.status));
    }

    return envelope<MaterialsOrder[]>(items);
  }),

  // Detail
  http.get("/api/v1/orders/:id", async ({ params }) => {
    await delay(120);
    const order = findOrder(params.id as string);
    if (!order) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Order ${params.id as string} not found`,
        status: 404,
      });
    }
    return envelope<MaterialsOrder>(order);
  }),

  // Confirm items available → status PREPARING
  // Body: { lineItems: { lineItemId, verifiedQuantity }[] } — partner has
  // verified actual stock for each line item before pickup is offered.
  http.post("/api/v1/orders/:id/confirm-items", async ({ params }) => {
    await delay(400);
    const idx = mockOrders.findIndex((o) => o.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Order not found",
        status: 404,
      });
    }
    const order = mockOrders[idx];
    if (order.status !== "NEW" && order.status !== "FUNDED") {
      return envelopeError({
        code: "INVALID_STATE",
        message: `Order is ${order.status}; items can only be confirmed when NEW or FUNDED`,
        status: 409,
      });
    }
    const updated = appendStatus(order, "PREPARING");
    mockOrders[idx] = updated;
    return envelope<MaterialsOrder>(updated);
  }),

  // Cancel order — partner-initiated. Allowed up to PREPARING.
  http.post("/api/v1/orders/:id/cancel", async ({ params }) => {
    await delay(400);
    const idx = mockOrders.findIndex((o) => o.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Order not found",
        status: 404,
      });
    }
    const order = mockOrders[idx];
    const cancellable: OrderStatus[] = [
      "NEW",
      "FUNDED",
      "CONFIRMED",
      "PREPARING",
    ];
    if (!cancellable.includes(order.status)) {
      return envelopeError({
        code: "INVALID_STATE",
        message: `Order is ${order.status}; cancellation is no longer possible`,
        status: 409,
      });
    }
    const updated = appendStatus(order, "CANCELLED");
    mockOrders[idx] = updated;
    return envelope<MaterialsOrder>(updated);
  }),

  // Confirm pickup → status PICKED_UP
  http.post("/api/v1/orders/:id/confirm-pickup", async ({ params }) => {
    await delay(400);
    const idx = mockOrders.findIndex((o) => o.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Order not found",
        status: 404,
      });
    }
    const order = mockOrders[idx];
    if (order.status !== "READY_FOR_PICKUP" && order.status !== "PREPARING") {
      return envelopeError({
        code: "INVALID_STATE",
        message: `Order is ${order.status}; pickup can only be confirmed when ready`,
        status: 409,
      });
    }
    const updated = appendStatus(order, "PICKED_UP");
    mockOrders[idx] = updated;
    return envelope<MaterialsOrder>(updated);
  }),

  // Return request: approve → RETURN_CONFIRMED
  http.post("/api/v1/orders/:id/return-request/approve", async ({ params }) => {
    await delay(400);
    const idx = mockOrders.findIndex((o) => o.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Order not found",
        status: 404,
      });
    }
    const order = mockOrders[idx];
    if (order.status !== "RETURN_REQUESTED") {
      return envelopeError({
        code: "INVALID_STATE",
        message: `No pending return request on this order`,
        status: 409,
      });
    }
    const updated = appendStatus(order, "RETURN_CONFIRMED");
    mockOrders[idx] = updated;
    return envelope<MaterialsOrder>(updated);
  }),

  // Return request: reject → RETURN_REJECTED
  http.post("/api/v1/orders/:id/return-request/reject", async ({ params }) => {
    await delay(400);
    const idx = mockOrders.findIndex((o) => o.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Order not found",
        status: 404,
      });
    }
    const order = mockOrders[idx];
    if (order.status !== "RETURN_REQUESTED") {
      return envelopeError({
        code: "INVALID_STATE",
        message: `No pending return request on this order`,
        status: 409,
      });
    }
    const updated = appendStatus(order, "RETURN_REJECTED");
    mockOrders[idx] = updated;
    return envelope<MaterialsOrder>(updated);
  }),
];
