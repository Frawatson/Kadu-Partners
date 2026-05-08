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
  StockStatus,
  UpdateItemPayload,
} from "@/types/catalog";
import { mockCategories, mockItems } from "@/mocks/data";
import { envelope, envelopeError, envelopeNoContent } from "@/mocks/envelope";

interface CatalogList {
  items: CatalogItem[];
  categories: CatalogCategory[];
  total: number;
  page: number;
  pageSize: number;
}

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function deriveStockStatus(qty: number): StockStatus {
  if (qty <= 0) return "OUT_OF_STOCK";
  if (qty <= 5) return "LOW_STOCK";
  return "IN_STOCK";
}

function isStockStatus(value: string): value is StockStatus {
  return (
    value === "IN_STOCK" || value === "LOW_STOCK" || value === "OUT_OF_STOCK"
  );
}

function clampPositiveInt(raw: string | null, fallback: number, max: number) {
  if (raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(max, Math.floor(parsed));
}

export const catalogHandlers = [
  // List with optional ?categoryId=, ?stockStatus=, ?q=, ?page=, ?pageSize=
  // The real backend will paginate server-side; we mirror the seam so the
  // page component can ship the shape it'll use later.
  http.get("/api/v1/catalog", async ({ request }) => {
    await delay(180);
    const url = new URL(request.url);
    const empty = url.searchParams.get("empty") === "1";
    const q = url.searchParams.get("q")?.trim().toLowerCase() ?? "";
    const categoryId = url.searchParams.get("categoryId") ?? "";
    const stockStatusParam = url.searchParams.get("stockStatus");
    const page = clampPositiveInt(url.searchParams.get("page"), 1, 100_000);
    const pageSize = clampPositiveInt(
      url.searchParams.get("pageSize"),
      DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );

    if (stockStatusParam && !isStockStatus(stockStatusParam)) {
      return envelopeError({
        code: "INVALID_FILTER",
        message: `Unknown stockStatus: ${stockStatusParam}`,
        status: 400,
      });
    }

    const source = empty ? [] : mockItems;
    const filtered = source.filter((item) => {
      if (categoryId && item.categoryId !== categoryId) return false;
      if (stockStatusParam && item.stockStatus !== stockStatusParam) return false;
      if (q.length > 0) {
        const haystack = `${item.name} ${item.sku ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const startIdx = (page - 1) * pageSize;
    const paged = filtered.slice(startIdx, startIdx + pageSize);

    return envelope<CatalogList>({
      items: paged,
      categories: mockCategories,
      total: filtered.length,
      page,
      pageSize,
    });
  }),

  // Create
  // Body extends CreateItemPayload with an optional `photos: string[]`
  // (URLs already returned by /uploads/store-photo; the catalog modal
  // uploads photos before submitting the create payload).
  http.post("/api/v1/catalog", async ({ request }) => {
    await delay(350);
    const body = (await request.json()) as CreateItemPayload & {
      photos?: string[];
    };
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
      photos: body.photos ?? [],
      sku: body.sku,
      status: "ACTIVE",
      createdAt: now,
      updatedAt: now,
    };
    // Prepend so the new row shows at the top of the list immediately.
    mockItems.unshift(created);
    return envelope<CatalogItem>(created, { status: 201 });
  }),

  // Update
  http.patch("/api/v1/catalog/:id", async ({ params, request }) => {
    await delay(300);
    const idx = mockItems.findIndex((i) => i.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: `Item ${params.id as string} not found`,
        status: 404,
      });
    }
    const patch = (await request.json()) as UpdateItemPayload & {
      photos?: string[];
    };
    const existing = mockItems[idx];
    // If the categoryId changes, update the denormalised categoryName too.
    let categoryName = existing.categoryName;
    if (patch.categoryId && patch.categoryId !== existing.categoryId) {
      const next = mockCategories.find((c) => c.id === patch.categoryId);
      if (!next) {
        return envelopeError({
          code: "INVALID_CATEGORY",
          message: `Unknown categoryId: ${patch.categoryId}`,
          status: 400,
        });
      }
      categoryName = next.name;
    }
    const merged: CatalogItem = {
      ...existing,
      ...patch,
      categoryName,
      stockStatus:
        patch.stockQuantity !== undefined
          ? deriveStockStatus(patch.stockQuantity)
          : existing.stockStatus,
      updatedAt: new Date().toISOString(),
    };
    mockItems[idx] = merged;
    return envelope<CatalogItem>(merged);
  }),

  // Delete
  http.delete("/api/v1/catalog/:id", async ({ params }) => {
    await delay(200);
    const idx = mockItems.findIndex((i) => i.id === params.id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Item not found",
        status: 404,
      });
    }
    mockItems.splice(idx, 1);
    return envelopeNoContent();
  }),
];
