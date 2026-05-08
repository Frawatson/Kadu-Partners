/**
 * Stores handlers — list, create, read, plus per-store sub-resources.
 *
 * Phase 4 builds the 5-step Add Store wizard against these endpoints.
 *
 * Terminology: a "store" in the design ≈ a `ShopLocation` in the data
 * model. The mocks reuse `mockLocations`.
 *
 * NOTE(backend-shape): paths and sub-resource shapes are guesses pending
 * the real OpenAPI.
 */

import { http, delay } from "msw";
import type { ShopLocation } from "@/types/partner";
import { mockLocations } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";

function findStore(id: string): ShopLocation | undefined {
  return mockLocations.find((s) => s.id === id);
}

export const storesHandlers = [
  // List
  http.get("/api/v1/stores", async () => {
    await delay(150);
    return envelope<ShopLocation[]>(mockLocations);
  }),

  // Create
  http.post("/api/v1/stores", async ({ request }) => {
    await delay(400);
    const body = (await request.json()) as Partial<ShopLocation>;
    const created: ShopLocation = {
      id: `loc-${Date.now()}`,
      name: body.name ?? "Untitled Store",
      address: body.address ?? { line1: "", city: "", country: "Liberia" },
      hours: body.hours ?? [],
      photos: body.photos ?? [],
      status: "SETUP_INCOMPLETE",
      itemCount: 0,
    };
    return envelope<ShopLocation>(created, { status: 201 });
  }),

  // Read one
  http.get("/api/v1/stores/:id", async ({ params }) => {
    await delay(120);
    const store = findStore(params.id as string);
    if (!store) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Store ${params.id as string} not found`,
        status: 404,
      });
    }
    return envelope<ShopLocation>(store);
  }),

  // Sub-resource: addresses (just the address field)
  http.get("/api/v1/stores/:id/locations", async ({ params }) => {
    await delay(100);
    const store = findStore(params.id as string);
    if (!store) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Store not found",
        status: 404,
      });
    }
    return envelope([store.address]);
  }),

  // Sub-resource: hours
  http.get("/api/v1/stores/:id/hours", async ({ params }) => {
    await delay(100);
    const store = findStore(params.id as string);
    if (!store) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Store not found",
        status: 404,
      });
    }
    return envelope(store.hours);
  }),

  // Sub-resource: upload a photo (echoes a fake URL; real impl will use presigned uploads)
  http.post("/api/v1/stores/:id/photos", async ({ params }) => {
    await delay(600);
    const store = findStore(params.id as string);
    if (!store) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Store not found",
        status: 404,
      });
    }
    return envelope<{ url: string }>(
      { url: `/mock/uploads/store-${params.id as string}-${Date.now()}.jpg` },
      { status: 201 },
    );
  }),

  // Pre-create photo upload — used by the Add Store wizard before a store
  // id exists. The real backend will likely return a presigned URL pair;
  // for mocks we just echo a fake URL.
  http.post("/api/v1/uploads/store-photo", async () => {
    await delay(600);
    return envelope<{ url: string }>(
      { url: `/mock/uploads/draft-${Date.now()}-${crypto.randomUUID()}.jpg` },
      { status: 201 },
    );
  }),
];
