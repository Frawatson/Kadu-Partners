/**
 * Catalog — Figma 1080:1099.
 *
 * Page shell: header (title + subtitle + Add Product CTA) → toolbar
 * (search + filters + Bulk Upload placeholder) → table → pagination.
 *
 * State (search, category, stockStatus, page) lives in URL search
 * params so deep-links + browser back/forward jump to the right view.
 *
 * PR-6B wiring:
 *   - "+ Add Product" header CTA + edit pencil → AddEditProductDialog
 *     (Figma 1080:1457 / 1562:4657). Submits POST /catalog or
 *     PATCH /catalog/:id.
 *   - Trash row action → KaduConfirmDialog (destructive) → DELETE
 *     /catalog/:id.
 *
 * Out of scope (deferred):
 *   - Price Range + Bulk Upload toolbar widgets — visual placeholders.
 *   - Bulk-select via row checkboxes — visual only (no toolbar in any
 *     frame yet).
 */

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Loader2, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { EmptyState } from "@/components/ui/empty-state";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import type { AppError } from "@/types/api";
import type {
  CatalogCategory,
  CatalogItem,
  CreateItemPayload,
  StockStatus,
  UpdateItemPayload,
} from "@/types/catalog";
import { CatalogTable } from "./components/catalog-table";
import { CatalogToolbar } from "./components/catalog-toolbar";
import { Pagination } from "./components/pagination";
import { AddEditProductDialog } from "./components/add-edit-product-dialog";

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

type EditorState =
  | { kind: "closed" }
  | { kind: "add" }
  | { kind: "edit"; item: CatalogItem };

type CreatePayload = CreateItemPayload & { photos?: string[] };
type UpdatePayload = UpdateItemPayload & { photos?: string[] };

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

  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["catalog", search, categoryId, stockStatus, page],
    queryFn: () => fetchCatalog({ q: search, categoryId, stockStatus, page }),
  });

  const [editor, setEditor] = useState<EditorState>({ kind: "closed" });
  const [deleting, setDeleting] = useState<CatalogItem | null>(null);
  const [editorError, setEditorError] = useState<string | null>(null);

  const invalidateCatalog = () => {
    queryClient.invalidateQueries({ queryKey: ["catalog"] }).catch(() => {
      /* invalidation is best-effort */
    });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreatePayload) => {
      const res = await apiClient.post<CatalogItem>("/catalog", payload);
      return res.data;
    },
    onSuccess: () => {
      invalidateCatalog();
      setEditor({ kind: "closed" });
      setEditorError(null);
    },
    onError: (err: AppError) => {
      setEditorError(err.message || "Couldn't create the product.");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      patch,
    }: {
      id: string;
      patch: UpdatePayload;
    }) => {
      const res = await apiClient.patch<CatalogItem>(
        `/catalog/${id}`,
        patch,
      );
      return res.data;
    },
    onSuccess: () => {
      invalidateCatalog();
      setEditor({ kind: "closed" });
      setEditorError(null);
    },
    onError: (err: AppError) => {
      setEditorError(err.message || "Couldn't save your changes.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/catalog/${id}`);
    },
    onSuccess: () => {
      invalidateCatalog();
      setDeleting(null);
    },
    onError: (err: AppError) => {
      console.error("[catalog] delete failed:", err.message);
    },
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
    setEditorError(null);
    setEditor({ kind: "add" });
  };
  const handleEdit = (item: CatalogItem) => {
    setEditorError(null);
    setEditor({ kind: "edit", item });
  };
  const handleDelete = (item: CatalogItem) => {
    setDeleting(item);
  };

  const handleEditorOpenChange = (next: boolean) => {
    if (createMutation.isPending || updateMutation.isPending) return;
    if (!next) {
      setEditor({ kind: "closed" });
      setEditorError(null);
    }
  };

  const handleEditorSubmit = (payload: CreatePayload | UpdatePayload) => {
    if (editor.kind === "add") {
      createMutation.mutate(payload as CreatePayload);
    } else if (editor.kind === "edit") {
      updateMutation.mutate({ id: editor.item.id, patch: payload });
    }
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
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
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
        onAddFirstProduct={handleAddProduct}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {data && data.total > 0 && (
        <Pagination
          total={data.total}
          page={data.page}
          pageSize={data.pageSize}
          onPageChange={handlePageChange}
        />
      )}

      <AddEditProductDialog
        open={editor.kind !== "closed"}
        onOpenChange={handleEditorOpenChange}
        mode={editor.kind === "edit" ? "edit" : "add"}
        initial={editor.kind === "edit" ? editor.item : undefined}
        categories={data?.categories ?? []}
        isPending={
          createMutation.isPending || updateMutation.isPending
        }
        errorMessage={editorError ?? undefined}
        onSubmit={handleEditorSubmit}
      />

      <KaduConfirmDialog
        open={deleting !== null}
        onOpenChange={(next) => {
          if (deleteMutation.isPending) return;
          if (!next) setDeleting(null);
        }}
        title="Delete this product?"
        description={
          deleting
            ? `"${deleting.name}" will be removed from your catalog. This action cannot be undone.`
            : "This action cannot be undone."
        }
        confirmLabel="Yes, delete"
        cancelLabel="Keep product"
        variant="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}

interface CatalogBodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: CatalogList | undefined;
  hasActiveFilter: boolean;
  onAddFirstProduct: () => void;
  onEdit: (item: CatalogItem) => void;
  onDelete: (item: CatalogItem) => void;
}

function CatalogBody({
  isLoading,
  isError,
  error,
  data,
  hasActiveFilter,
  onAddFirstProduct,
  onEdit,
  onDelete,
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
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-[8px] bg-white">
        <EmptyState
          title="No products yet"
          description="Add your first product to start selling."
        />
        <button
          type="button"
          onClick={onAddFirstProduct}
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          <Plus aria-hidden className="size-4" />
          Add your first product
        </button>
      </div>
    );
  }

  return (
    <CatalogTable items={data.items} onEdit={onEdit} onDelete={onDelete} />
  );
}
