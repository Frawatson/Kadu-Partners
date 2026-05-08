/**
 * Reviews — Figma 1258:20332.
 *
 * Header → aggregate summary card → toolbar (rating filter) →
 * paginated list of review rows → empty / loading / error states.
 *
 * URL state: `?rating=&page=` so deep-links + browser back/forward jump
 * back to the right view (matches Wallet, Orders, Catalog).
 *
 * The reply create/edit/delete UI (PR-8B) replaces the current
 * read-only reply rendering inside `ReviewRow`.
 */

import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { AppError } from "@/types/api";
import type { ReviewListResponse, ReviewRating } from "@/types/review";
import { Pagination } from "@/features/catalog/components/pagination";
import { EmptyState } from "@/components/ui/empty-state";
import { ReviewSummaryCard } from "./components/review-summary-card";
import { ReviewRow } from "./components/review-row";
import {
  RatingFilter,
  type RatingFilterValue,
} from "./components/rating-filter";

const PAGE_SIZE = 10;

function parsePage(raw: string | null): number {
  if (!raw) return 1;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.floor(n);
}

function parseRating(raw: string | null): RatingFilterValue {
  if (!raw) return "all";
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1 || n > 5) return "all";
  return n as ReviewRating;
}

interface FetchArgs {
  rating: RatingFilterValue;
  page: number;
}

async function fetchReviews({
  rating,
  page,
}: FetchArgs): Promise<ReviewListResponse> {
  const params = new URLSearchParams();
  if (rating !== "all") params.set("rating", String(rating));
  params.set("page", String(page));
  params.set("pageSize", String(PAGE_SIZE));
  const res = await apiClient.get<ReviewListResponse>(
    `/reviews?${params.toString()}`,
  );
  return res.data;
}

export function ReviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rating = parseRating(searchParams.get("rating"));
  const page = parsePage(searchParams.get("page"));

  const query = useQuery({
    queryKey: ["reviews", { rating, page }],
    queryFn: () => fetchReviews({ rating, page }),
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

  const handleRatingChange = (next: RatingFilterValue) => {
    updateParams({
      rating: next === "all" ? null : String(next),
      page: null,
    });
  };
  const handlePageChange = (next: number) => {
    updateParams({ page: next === 1 ? null : String(next) });
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
          Reviews
        </h1>
        <p className="font-geist text-[14px] text-kadu-description">
          See what customers say about your shop and reply where it matters.
        </p>
      </header>

      <SummarySection query={query} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <RatingFilter value={rating} onChange={handleRatingChange} />
      </div>

      <ListBody query={query} hasFilter={rating !== "all"} />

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

interface SectionProps {
  query: UseQueryResult<ReviewListResponse>;
}

function SummarySection({ query }: SectionProps) {
  if (!query.data) {
    return (
      <div
        aria-hidden
        className="h-[180px] animate-pulse rounded-[8px] bg-white"
      />
    );
  }
  return <ReviewSummaryCard summary={query.data.summary} />;
}

function ListBody({
  query,
  hasFilter,
}: SectionProps & { hasFilter: boolean }) {
  if (query.isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[240px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading reviews…</span>
      </div>
    );
  }
  if (query.isError) {
    const err = query.error as unknown as AppError | undefined;
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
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
            ? "Try a different rating, or clear the filter to see all reviews."
            : "Once customers leave reviews, you'll see them here."
        }
        className="min-h-[240px] rounded-[8px] bg-white p-8"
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
