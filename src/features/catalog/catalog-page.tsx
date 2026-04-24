/**
 * Catalog Page — partner's product catalog management.
 *
 * Features:
 * - Category tabs (All + each category)
 * - Search + filter (LOW_STOCK, OUT_OF_STOCK)
 * - Item cards with quick actions (edit, toggle availability)
 * - Add / edit item slide-over (stub — dev fills from Figma)
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Package } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useLocationStore } from "@/stores/location.store";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { CatalogItem, CatalogCategory, StockFilter } from "@/types/catalog";

interface ItemsResponse {
  items: CatalogItem[];
  total: number;
}

const STOCK_FILTER_LABELS: Record<StockFilter, string> = {
  ALL: "All",
  IN_STOCK: "In Stock",
  LOW_STOCK: "Low Stock",
  OUT_OF_STOCK: "Out of Stock",
};

export function CatalogPage() {
  const activeLocationId = useLocationStore((s) => s.activeLocationId);
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState("");
  const stockFilter = (searchParams.get("filter") as StockFilter) ?? "ALL";
  const editItemId = searchParams.get("edit");

  // Categories
  const { data: categories } = useQuery<CatalogCategory[]>({
    queryKey: ["catalog-categories", activeLocationId],
    queryFn: async () => {
      const res = await apiClient.get<CatalogCategory[]>("/partner/catalog/categories", {
        params: { locationId: activeLocationId },
      });
      return res.data;
    },
    enabled: !!activeLocationId,
  });

  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);

  // Items
  const { data, isLoading } = useQuery<ItemsResponse>({
    queryKey: ["catalog-items", activeLocationId, activeCategoryId, stockFilter, search],
    queryFn: async () => {
      const res = await apiClient.get<ItemsResponse>("/partner/catalog/items", {
        params: {
          locationId: activeLocationId,
          categoryId: activeCategoryId ?? undefined,
          stockFilter: stockFilter !== "ALL" ? stockFilter : undefined,
          q: search || undefined,
        },
      });
      return res.data;
    },
    enabled: !!activeLocationId,
  });

  const toggleAvailability = useMutation({
    mutationFn: async ({ itemId, status }: { itemId: string; status: "ACTIVE" | "DISABLED" }) => {
      await apiClient.patch(`/partner/catalog/items/${itemId}`, { status });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalog-items"] }),
  });

  return (
    <div className="space-y-5 p-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-geist text-xl font-semibold text-kadu-text">Catalog</h1>
          <p className="mt-0.5 font-satoshi text-sm text-kadu-gray">
            Manage the products your shop sells
          </p>
        </div>
        <button
          onClick={() => setSearchParams({ add: "item" })}
          className="flex items-center gap-2 rounded-full bg-kadu-navy px-4 py-2.5 font-satoshi text-sm font-medium text-white hover:bg-[#0d2050] transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add item
        </button>
      </div>

      {/* Filters row */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-kadu-gray" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items…"
            className="w-full rounded-xl border border-kadu-border bg-kadu-surface pl-9 pr-4 py-2.5 font-satoshi text-sm text-kadu-text outline-none focus:border-kadu-navy transition-colors"
          />
        </div>

        {/* Stock filter */}
        <div className="flex gap-1">
          {(Object.keys(STOCK_FILTER_LABELS) as StockFilter[]).map((filter) => (
            <button
              key={filter}
              onClick={() => setSearchParams(filter === "ALL" ? {} : { filter })}
              className={cn(
                "rounded-full border px-3 py-1.5 font-satoshi text-xs transition-colors",
                stockFilter === filter
                  ? "border-kadu-navy bg-kadu-navy text-white"
                  : "border-kadu-border bg-kadu-surface text-kadu-gray hover:border-kadu-navy/40",
              )}
            >
              {STOCK_FILTER_LABELS[filter]}
            </button>
          ))}
        </div>
      </div>

      {/* Category tabs */}
      {categories && categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveCategoryId(null)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 font-satoshi text-sm transition-colors",
              activeCategoryId === null
                ? "border-kadu-navy bg-kadu-navy text-white"
                : "border-kadu-border bg-kadu-surface text-kadu-text hover:border-kadu-navy/30",
            )}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategoryId(cat.id)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 font-satoshi text-sm transition-colors",
                activeCategoryId === cat.id
                  ? "border-kadu-navy bg-kadu-navy text-white"
                  : "border-kadu-border bg-kadu-surface text-kadu-text hover:border-kadu-navy/30",
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Items grid */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-48 animate-pulse rounded-2xl bg-kadu-bg" />
          ))}
        </div>
      ) : !data?.items.length ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Package className="h-10 w-10 text-kadu-gray/30" />
          <p className="mt-3 font-geist text-base font-medium text-kadu-text">No items found</p>
          <p className="mt-1 font-satoshi text-sm text-kadu-gray">
            {search ? "Try a different search term." : "Add your first catalog item to get started."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onEdit={() => setSearchParams({ edit: item.id })}
              onToggle={(status) => toggleAvailability.mutate({ itemId: item.id, status })}
              isEditing={editItemId === item.id}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Item Card ────────────────────────────────────────────────────────────────

function ItemCard({
  item,
  onEdit,
  onToggle,
  isEditing: _isEditing,
}: {
  item: CatalogItem;
  onEdit: () => void;
  onToggle: (status: "ACTIVE" | "DISABLED") => void;
  isEditing: boolean;
}) {
  const stockBadge: Record<string, string> = {
    IN_STOCK: "bg-green-100 text-green-700",
    LOW_STOCK: "bg-amber-100 text-amber-700",
    OUT_OF_STOCK: "bg-red-100 text-red-700",
  };

  return (
    <div className="rounded-2xl border border-kadu-border bg-kadu-surface p-4">
      {/* Item image placeholder */}
      <div className="mb-3 h-28 overflow-hidden rounded-xl bg-kadu-bg flex items-center justify-center">
        {item.photos?.[0] ? (
          <img src={item.photos[0]} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <Package className="h-8 w-8 text-kadu-gray/30" />
        )}
      </div>

      <p className="font-satoshi text-sm font-medium text-kadu-text line-clamp-1">{item.name}</p>
      <p className="mt-0.5 font-satoshi text-xs text-kadu-gray line-clamp-1">{item.categoryName}</p>

      <div className="mt-2 flex items-center justify-between">
        <span className="font-geist text-sm font-semibold text-kadu-text">
          {formatCents(item.price)}
        </span>
        <span className={cn("rounded-full px-2 py-0.5 font-satoshi text-xs", stockBadge[item.stockStatus] ?? "bg-gray-100 text-gray-500")}>
          {item.stockStatus === "OUT_OF_STOCK"
            ? "Out of stock"
            : item.stockStatus === "LOW_STOCK"
              ? `${item.stockQuantity} left`
              : "In stock"}
        </span>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          onClick={onEdit}
          className="flex-1 rounded-lg border border-kadu-border py-1.5 font-satoshi text-xs text-kadu-text hover:bg-kadu-bg transition-colors"
        >
          Edit
        </button>
        <button
          onClick={() => onToggle(item.status === "ACTIVE" ? "DISABLED" : "ACTIVE")}
          className={cn(
            "flex-1 rounded-lg py-1.5 font-satoshi text-xs transition-colors",
            item.status === "ACTIVE"
              ? "bg-kadu-bg text-kadu-gray hover:bg-red-50 hover:text-kadu-danger"
              : "bg-kadu-navy text-white hover:bg-[#0d2050]",
          )}
        >
          {item.status === "ACTIVE" ? "Disable" : "Enable"}
        </button>
      </div>
    </div>
  );
}
