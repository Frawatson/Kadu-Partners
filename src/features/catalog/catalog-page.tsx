/**
 * Catalog — Figma 1080:1099.
 *
 * Page shell: header (title + subtitle + Add Product CTA) → toolbar
 * (search + filters + Bulk Upload placeholder) → table → pagination.
 *
 * State (search, category, stockStatus, page) lives in URL search
 * params so deep-links + browser back/forward jump to the right view.
 *
 * Out of scope for PR-6A (lands in PR-6B):
 * - "+ Add Product" CTA opens the modal — currently a no-op placeholder.
 * - Pencil + trash row actions — currently disabled buttons.
 * - Price Range + Bulk Upload toolbar widgets — visual placeholders.
 * - Bulk-select via row checkboxes — visual only (no toolbar ever shows).
 */

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Loader2, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { EmptyState } from "@/components/ui/empty-state";
import type { AppError } from "@/types/api";
import type {
  CatalogCategory,
  CatalogItem,
  StockStatus,
} from "@/types/catalog";
import { CatalogTable } from "./components/catalog-table";
import { CatalogToolbar } from "./components/catalog-toolbar";
import { Pagination } from "./components/pagination";

const PAGE_SIZE = 20;

interface CatalogList {
  items: CatalogItem[];
  categories: CatalogCategory[];
  total: number;
  page: number;
  pageSize: number;
}

function isStockStatus(value: string): value is StockStatus {
  return (
    value === "IN_STOCK" || value === "LOW_STOCK" || value === "OUT_OF_STOCK"
  );
}

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

interface ListQueryArgs {
  q: string;
  categoryId: string;
  stockStatus: StockStatus | "";
  page: number;
}

async function fetchCatalog({
  q,
  categoryId,
  stockStatus,
  page,
}: ListQueryArgs): Promise<CatalogList> {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (categoryId) params.set("categoryId", categoryId);
  if (stockStatus) params.set("stockStatus", stockStatus);
  params.set("page", String(page));
  params.set("pageSize", String(PAGE_SIZE));
  const res = await apiClient.get<CatalogList>(
    `/catalog?${params.toString()}`,
  );
  return res.data;
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const categoryId = searchParams.get("category") ?? "";
  const stockParam = searchParams.get("stock") ?? "";
  const stockStatus: StockStatus | "" = isStockStatus(stockParam)
    ? stockParam
    : "";
  const page = parsePage(searchParams.get("page"));

  const hasActiveFilter =
    search.trim().length > 0 ||
    categoryId.length > 0 ||
    stockStatus.length > 0;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["catalog", search, categoryId, stockStatus, page],
    queryFn: () => fetchCatalog({ q: search, categoryId, stockStatus, page }),
  });

  const updateParams = (patch: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(patch)) {
          if (value === null || value === "") {
            params.delete(key);
          } else {
            params.set(key, value);
          }
        }
        return params;
      },
      { replace: true },
    );
  };

  const handleSearchChange = (next: string) => {
    // Reset to page 1 whenever a filter changes — otherwise the user
    // could land on page 5 of a 1-page result set.
    updateParams({ q: next, page: null });
  };
  const handleCategoryChange = (next: string) => {
    updateParams({ category: next, page: null });
  };
  const handleStockStatusChange = (next: StockStatus | "") => {
    updateParams({ stock: next, page: null });
  };
  const handlePageChange = (next: number) => {
    updateParams({ page: next === 1 ? null : String(next) });
  };

  const handleAddProduct = () => {
    // Wired up in PR-6B.
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
            Catalog
          </h1>
          <p className="mt-1 font-geist text-[14px] text-kadu-description">
            Manage your products, prices and inventory.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddProduct}
          disabled
          aria-disabled="true"
          title="Add Product — coming in PR-6B"
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white opacity-60 cursor-not-allowed"
        >
          <Plus aria-hidden className="size-4" />
          Add Product
        </button>
      </header>

      <CatalogToolbar
        search={search}
        onSearchChange={handleSearchChange}
        categoryId={categoryId}
        onCategoryChange={handleCategoryChange}
        stockStatus={stockStatus}
        onStockStatusChange={handleStockStatusChange}
        categories={data?.categories ?? []}
      />

      <CatalogBody
        isLoading={isLoading}
        isError={isError}
        error={error}
        data={data}
        hasActiveFilter={hasActiveFilter}
      />

      {data && data.total > 0 && (
        <Pagination
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}

interface CatalogBodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: CatalogList | undefined;
  hasActiveFilter: boolean;
}

function CatalogBody({
  isLoading,
  isError,
  error,
  data,
  hasActiveFilter,
}: CatalogBodyProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[320px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading products…</span>
      </div>
    );
  }
  if (isError) {
    const message =
      (error as AppError | undefined)?.message ??
      "We couldn't load your catalog. Please try again in a moment.";
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {message}
      </div>
    );
  }
  if (!data || data.items.length === 0) {
    if (hasActiveFilter) {
      return (
        <div className="flex min-h-[320px] items-center justify-center rounded-[8px] bg-white">
          <EmptyState
            title="No matching products"
            description="No products matched your filters. Try clearing one or all of them."
          />
        </div>
      );
    }
    return (
      <div className="flex min-h-[320px] items-center justify-center rounded-[8px] bg-white">
        <EmptyState
          title="No products yet"
          description="Add your first product to start selling."
        />
      </div>
    );
  }

  return <CatalogTable items={data.items} />;
}
