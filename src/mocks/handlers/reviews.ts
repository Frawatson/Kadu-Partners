/**
 * Reviews handlers — list (paginated, filtered, with summary) + reply.
 *
 * Phase 8 (Reviews) is the consumer. Mock data lives in `mocks/data` so
 * tests can snapshot/restore between cases (matches the wallet pattern).
 *
 * NOTE(backend-shape): paths + query params are guesses against the
 * real Phase 8 backend contract. Reply edit/delete handlers land in
 * PR-8B; this file ships the list shape now so the page can render
 * against real data.
 */

import { http, delay } from "msw";
import { mockReviews } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";
import type {
  RatingDistribution,
  Review,
  ReviewListResponse,
  ReviewRating,
  ReviewSummary,
} from "@/types/review";

const DEFAULT_PAGE_SIZE = 10;
const MAX_PAGE_SIZE = 100;

function clampPositiveInt(raw: string | null, fallback: number, max: number) {
  if (raw === null || raw === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(max, Math.floor(parsed));
}

function isReviewRating(n: number): n is ReviewRating {
  return Number.isInteger(n) && n >= 1 && n <= 5;
}

function emptyDistribution(): RatingDistribution {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

/**
 * Compute the aggregate summary from the unfiltered review list. The
 * page renders this card unchanged across rating-filter changes, so it
 * intentionally does not depend on the visible page slice.
 */
export function computeReviewSummary(reviews: Review[]): ReviewSummary {
  const distribution = emptyDistribution();
  for (const r of reviews) {
    distribution[r.rating]++;
  }
  const total = reviews.length;
  if (total === 0) return { average: 0, total: 0, distribution };
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  // Rounded to one decimal place; `4.65` → `4.7`.
  const average = Math.round((sum / total) * 10) / 10;
  return { average, total, distribution };
}

interface ReplyBody {
  text: string;
}

export const reviewsHandlers = [
  http.get("/api/v1/reviews", async ({ request }) => {
    await delay(150);
    const url = new URL(request.url);
    const page = clampPositiveInt(url.searchParams.get("page"), 1, 100_000);
    const pageSize = clampPositiveInt(
      url.searchParams.get("pageSize"),
      DEFAULT_PAGE_SIZE,
      MAX_PAGE_SIZE,
    );

    // Optional ?rating= filter — must be 1, 2, 3, 4, or 5.
    let ratingFilter: ReviewRating | null = null;
    const ratingParam = url.searchParams.get("rating");
    if (ratingParam !== null && ratingParam !== "") {
      const n = Number(ratingParam);
      if (!isReviewRating(n)) {
        return envelopeError({
          code: "INVALID_FILTER",
          message: `rating must be an integer 1-5, got ${ratingParam}`,
          status: 400,
        });
      }
      ratingFilter = n;
    }

    // Aggregate is computed from the *unfiltered* list so the card
    // stays stable as the user toggles the rating filter.
    const summary = computeReviewSummary(mockReviews);

    const filtered =
      ratingFilter === null
        ? mockReviews
        : mockReviews.filter((r) => r.rating === ratingFilter);

    // Newest-first.
    const sorted = [...filtered].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );

    const startIdx = (page - 1) * pageSize;
    const items = sorted.slice(startIdx, startIdx + pageSize);

    return envelope<ReviewListResponse>({
      items,
      summary,
      total: filtered.length,
      page,
      pageSize,
    });
  }),

  // Reply handlers (POST only for now). PR-8B fixes the in-place
  // mutation + adds PATCH/DELETE for the full edit lifecycle.
  http.post("/api/v1/reviews/:id/reply", async ({ params, request }) => {
    await delay(300);
    const review = mockReviews.find((r) => r.id === (params.id as string));
    if (!review) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Review not found",
        status: 404,
      });
    }
    const body = (await request.json()) as ReplyBody;
    if (typeof body.text !== "string" || body.text.trim().length === 0) {
      return envelopeError({
        code: "INVALID_REPLY",
        message: "Reply text is required",
        status: 400,
      });
    }
    const updated: Review = {
      ...review,
      reply: { text: body.text.trim(), createdAt: new Date().toISOString() },
    };
    return envelope<Review>(updated);
  }),
];
