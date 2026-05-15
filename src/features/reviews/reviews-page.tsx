/**
 * Reviews — Figma 1258:20332.
 *
 * Header → 4 KPI cards → Rating Distribution card → sentiment tabs +
 * sort dropdown → paginated list of review rows → empty / loading /
 * error states.
 *
 * URL state: `?filter=&sort=&page=` so deep-links + browser back/
 * forward jump back to the right view (matches Wallet/Catalog/Orders).
 *
 * The reply create/edit/delete UI is owned by `<ReviewRow>`.
 */

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { AppError } from "@/types/api";
import type {
  ReviewFilter,
  ReviewListResponse,
  ReviewSort,
} from "@/types/review";
import { Pagination } from "@/features/catalog/components/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { RatingDistributionCard } from "./components/rating-distribution-card";
import { ReviewKpiCards } from "./components/review-kpi-cards";
import { ReviewRow } from "./components/review-row";
import { ReviewTabs } from "./components/review-tabs";
import { SortDropdown } from "./components/sort-dropdown";

const PAGE_SIZE = 10;

const VALID_FILTERS: readonly ReviewFilter[] = [
  "all",
  "positive",
  "neutral",
  "negative",
  "not-replied",
];
const VALID_SORTS: readonly ReviewSort[] = ["recent", "highest", "lowest"];

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

function parseFilter(raw: string | null): ReviewFilter {
  if (!raw) return "all";
  return (VALID_FILTERS as readonly string[]).includes(raw)
    ? (raw as ReviewFilter)
    : "all";
}

function parseSort(raw: string | null): ReviewSort {
  if (!raw) return "recent";
  return (VALID_SORTS as readonly string[]).includes(raw)
    ? (raw as ReviewSort)
    : "recent";
}

interface FetchArgs {
  filter: ReviewFilter;
  sort: ReviewSort;
  page: number;
}

async function fetchReviews({
  filter,
  sort,
  page,
}: FetchArgs): Promise<ReviewListResponse> {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("filter", filter);
  if (sort !== "recent") params.set("sort", sort);
  params.set("page", String(page));
  params.set("pageSize", String(PAGE_SIZE));
  const res = await apiClient.get<ReviewListResponse>(
    `/reviews?${params.toString()}`,
  );
  return res.data;
}

export function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = parseFilter(searchParams.get("filter"));
  const sort = parseSort(searchParams.get("sort"));
  const page = parsePage(searchParams.get("page"));

  const query = useQuery({
    queryKey: ["reviews", { filter, sort, page }],
    queryFn: () => fetchReviews({ filter, sort, page }),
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

  const handleFilterChange = (next: ReviewFilter) => {
    updateParams({
      filter: next === "all" ? null : next,
      page: null,
    });
  };
  const handleSortChange = (next: ReviewSort) => {
    updateParams({ sort: next === "recent" ? null : next });
  };
  const handlePageChange = (next: number) => {
    updateParams({ page: next === 1 ? null : String(next) });
  };

  const summary = query.data?.summary;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
          Reviews
        </h1>
        <p className="font-geist text-[14px] text-kadu-description">
          Monitor and respond to customer feedback.
        </p>
      </header>

      {summary ? (
        <ReviewKpiCards summary={summary} />
      ) : (
        <KpiSkeletons />
      )}

      {summary ? (
        <RatingDistributionCard summary={summary} />
      ) : (
        <div
          aria-hidden
          className="h-[180px] animate-pulse rounded-[12px] bg-white"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ReviewTabs
          value={filter}
          onChange={handleFilterChange}
          unrepliedCount={summary?.unrepliedCount ?? 0}
        />
        <SortDropdown value={sort} onChange={handleSortChange} />
      </div>

      <ListBody query={query} hasFilter={filter !== "all"} />

      {query.data && query.data.total > 0 && (
        <Pagination
          total={query.data.total}
          page={query.data.page}
          pageSize={query.data.pageSize}
          onPageChange={handlePageChange}
        />
      )}
    </div>
  );
}

function KpiSkeletons() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          aria-hidden
          className="h-[110px] animate-pulse rounded-[12px] bg-white"
        />
      ))}
    </div>
  );
}

interface ListBodyProps {
  query: UseQueryResult<ReviewListResponse>;
  hasFilter: boolean;
}

function ListBody({ query, hasFilter }: ListBodyProps) {
  if (query.isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[240px] items-center justify-center rounded-[12px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading reviews…</span>
      </div>
    );
  }
  if (query.isError) {
    const err = query.error as unknown as AppError | undefined;
    return (
      <div className="rounded-[12px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {err?.message ??
          "We couldn't load your reviews. Please try again in a moment."}
      </div>
    );
  }
  const items = query.data?.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        title={hasFilter ? "No reviews match this filter" : "No reviews yet"}
        description={
          hasFilter
            ? "Try a different filter, or clear it to see all reviews."
            : "Once customers leave reviews, you'll see them here."
        }
        className="min-h-[240px] rounded-[12px] bg-white p-8"
      />
    );
  }
  return (
    <ul aria-label="Reviews" className="flex flex-col gap-3">
      {items.map((review) => (
        <li key={review.id}>
          <ReviewRow review={review} />
        </li>
      ))}
    </ul>
  );
}
