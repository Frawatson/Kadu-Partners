import { http, HttpResponse, delay } from "msw";
import { mockItems, mockCategories } from "@/mocks/data";

export const catalogHandlers = [
  // List items
  http.get("/api/v1/partner/catalog/items", async () => {
    await delay(300);
    return HttpResponse.json({
      data: { items: mockItems, total: mockItems.length, hasMore: false },
      meta: { requestId: "req_mock_items", serverTime: new Date().toISOString() },
    });
  }),

  // Get single item
  http.get("/api/v1/partner/catalog/items/:id", async ({ params }) => {
    await delay(200);
    const item = mockItems.find((i) => i.id === params["id"]);
    if (!item) {
      return HttpResponse.json(
        { error: { code: "NOT_FOUND", message: "Item not found", retryable: false } },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      data: item,
      meta: { requestId: "req_mock_item", serverTime: new Date().toISOString() },
    });
  }),

  // Create item
  http.post("/api/v1/partner/catalog/items", async ({ request }) => {
    await delay(500);
    const body = await request.json() as Record<string, unknown>;
    const newItem = {
      id: `item-${Date.now()}`,
      categoryName: mockCategories.find((c) => c.id === body["categoryId"])?.name ?? "Unknown",
      stockStatus: (body["stockQuantity"] as number) > 5 ? "IN_STOCK" : (body["stockQuantity"] as number) > 0 ? "LOW_STOCK" : "OUT_OF_STOCK",
      status: "ACTIVE",
      photos: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...body,
    };
    return HttpResponse.json({ data: newItem, meta: { requestId: "req_mock_create", serverTime: new Date().toISOString() } }, { status: 201 });
  }),

  // Update item
  http.patch("/api/v1/partner/catalog/items/:id", async ({ params, request }) => {
    await delay(400);
    const item = mockItems.find((i) => i.id === params["id"]);
    if (!item) return HttpResponse.json({ error: { code: "NOT_FOUND", message: "Not found", retryable: false } }, { status: 404 });
    const body = await request.json() as Record<string, unknown>;
    return HttpResponse.json({
      data: { ...item, ...body, updatedAt: new Date().toISOString() },
      meta: { requestId: "req_mock_update", serverTime: new Date().toISOString() },
    });
  }),

  // List categories
  http.get("/api/v1/partner/catalog/categories", async () => {
    await delay(200);
    return HttpResponse.json({
      data: mockCategories,
      meta: { requestId: "req_mock_cats", serverTime: new Date().toISOString() },
    });
  }),

  // Create category
  http.post("/api/v1/partner/catalog/categories", async ({ request }) => {
    await delay(400);
    const body = await request.json() as { name: string };
    return HttpResponse.json({
      data: { id: `cat-${Date.now()}`, name: body.name, itemCount: 0, displayOrder: mockCategories.length + 1 },
      meta: { requestId: "req_mock_cat_create", serverTime: new Date().toISOString() },
    }, { status: 201 });
  }),
];
