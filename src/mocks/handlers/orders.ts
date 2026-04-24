import { http, HttpResponse, delay } from "msw";
import { mockOrders } from "@/mocks/data";

export const orderHandlers = [
  // List orders
  http.get("/api/v1/partner/orders", async ({ request }) => {
    await delay(350);
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    const locationId = url.searchParams.get("locationId") ?? "loc-001";

    let orders = mockOrders.filter((o) => o.locationId === locationId);
    if (status) {
      orders = orders.filter((o) => o.status === status);
    }

    return HttpResponse.json({
      data: { items: orders, total: orders.length, hasMore: false },
      meta: { requestId: "req_mock_orders", serverTime: new Date().toISOString() },
    });
  }),

  // Get single order
  http.get("/api/v1/partner/orders/:id", async ({ params }) => {
    await delay(250);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) {
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Order not found", retryable: false } },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      data: order,
      meta: { requestId: "req_mock_order", serverTime: new Date().toISOString() },
    });
  }),

  // Confirm order (FUNDED → CONFIRMED)
  http.post("/api/v1/partner/orders/:id/confirm", async ({ params }) => {
    await delay(500);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: { ...order, status: "CONFIRMED", updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_confirm", serverTime: new Date().toISOString() },
    });
  }),

  // Mark preparing (CONFIRMED → PREPARING)
  http.post("/api/v1/partner/orders/:id/preparing", async ({ params }) => {
    await delay(400);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: { ...order, status: "PREPARING", updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_prep", serverTime: new Date().toISOString() },
    });
  }),

  // Mark ready for pickup (PREPARING → READY_FOR_PICKUP)
  http.post("/api/v1/partner/orders/:id/ready", async ({ params }) => {
    await delay(400);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: {
        ...order,
        status: "READY_FOR_PICKUP",
        pickupCode: "A3K7F2",
        pickupCodeExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
        updatedAt: new Date().toISOString(),
      },
      meta: { requestId: "req_mock_ready", serverTime: new Date().toISOString() },
    });
  }),

  // Verify pickup — confirm the contractor's code
  http.post("/api/v1/materials-orders/:id/pickup/verify", async ({ params }) => {
    await delay(600);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: { ...order, status: "PICKED_UP", updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_pickup", serverTime: new Date().toISOString() },
    });
  }),

  // Confirm return
  http.post("/api/v1/materials-orders/:id/return/confirm", async ({ params }) => {
    await delay(600);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: { ...order, status: "RETURN_CONFIRMED", updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_return_confirm", serverTime: new Date().toISOString() },
    });
  }),

  // Reject return
  http.post("/api/v1/materials-orders/:id/return/reject", async ({ params }) => {
    await delay(600);
    const order = mockOrders.find((o) => o.id === params["id"]);
    if (!order) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    return HttpResponse.json({
      data: { ...order, status: "RETURN_REJECTED", updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_return_reject", serverTime: new Date().toISOString() },
    });
  }),
];
