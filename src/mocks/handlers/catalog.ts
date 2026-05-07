/**
 * Catalog handlers — list (with categories), create, update, delete items.
 *
 * Phase 6 (Catalog) is the primary consumer.
 *
 * NOTE(backend-shape): real backend may split categories to a separate
 * endpoint; this stub returns both in one payload for convenience.
 */

import { http, delay } from "msw";
import type {
  CatalogCategory,
  CatalogItem,
  CreateItemPayload,
  UpdateItemPayload,
} from "@/types/catalog";
import { mockCategories, mockItems } from "@/mocks/data";
import { envelope, envelopeError, envelopeNoContent } from "@/mocks/envelope";

interface CatalogList {
  items: CatalogItem[];
  categories: CatalogCategory[];
}

function findItem(id: string): CatalogItem | undefined {
  return mockItems.find((i) => i.id === id);
}

function deriveStockStatus(qty: number): CatalogItem["stockStatus"] {
  if (qty <= 0) return "OUT_OF_STOCK";
  if (qty <= 5) return "LOW_STOCK";
  return "IN_STOCK";
}

export const catalogHandlers = [
  // List (items + categories)
  http.get("/api/v1/catalog", async () => {
    await delay(180);
    return envelope<CatalogList>({ items: mockItems, categories: mockCategories });
  }),

  // Create
  http.post("/api/v1/catalog", async ({ request }) => {
    await delay(350);
    const body = (await request.json()) as CreateItemPayload;
    const category = mockCategories.find((c) => c.id === body.categoryId);
    if (!category) {
      return envelopeError({
        code: "INVALID_CATEGORY",
        message: `Unknown categoryId: ${body.categoryId}`,
        status: 400,
      });
    }
    const now = new Date().toISOString();
    const created: CatalogItem = {
      id: `item-${Date.now()}`,
      name: body.name,
      description: body.description,
      categoryId: category.id,
      categoryName: category.name,
      price: body.price,
      stockQuantity: body.stockQuantity,
      stockStatus: deriveStockStatus(body.stockQuantity),
      photos: [],
      sku: body.sku,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    return envelope<CatalogItem>(created, { status: 201 });
  }),

  // Update
  http.patch("/api/v1/catalog/:id", async ({ params, request }) => {
    await delay(300);
    const existing = findItem(params.id as string);
    if (!existing) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Item ${params.id as string} not found`,
        status: 404,
      });
    }
    const patch = (await request.json()) as UpdateItemPayload;
    const merged: CatalogItem = {
      ...existing,
      ...patch,
      stockStatus:
        patch.stockQuantity !== undefined
          ? deriveStockStatus(patch.stockQuantity)
          : existing.stockStatus,
      updatedAt: new Date().toISOString(),
    };
    return envelope<CatalogItem>(merged);
  }),

  // Delete
  http.delete("/api/v1/catalog/:id", async ({ params }) => {
    await delay(200);
    const existing = findItem(params.id as string);
    if (!existing) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Item not found",
        status: 404,
      });
    }
    return envelopeNoContent();
  }),
];
