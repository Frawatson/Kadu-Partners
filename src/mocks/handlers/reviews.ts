/**
 * Reviews handlers — list (paginated, filtered, with summary) + reply
 * lifecycle (create / edit / delete).
 *
 * Phase 8 (Reviews) is the consumer. Mock data lives in `mocks/data` so
 * tests can snapshot/restore between cases (matches the wallet
 * pattern). Mutations all update `mockReviews` in place so a subsequent
 * GET reflects the persisted change — fixes the no-op POST bug from
 * the earlier scaffold.
 *
 * NOTE(backend-shape): paths + query params are guesses against the
 * real Phase 8 backend contract.
 */

import { http, delay } from "msw";
import { mockReviews } from "@/mocks/data";
import { envelope, envelopeError, envelopeNoContent } from "@/mocks/envelope";
import {
  MAX_REPLY_LENGTH,
  type RatingDistribution,
  type Review,
  type ReviewListResponse,
  type ReviewRating,
  type ReviewReply,
  type ReviewSummary,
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

/**
 * Validate + trim a reply body. Returns the trimmed text on success or
 * an HttpResponse the handler should return immediately.
 */
function validateReplyText(
  raw: unknown,
): { ok: true; text: string } | { ok: false; response: Response } {
  if (typeof raw !== "string" || raw.trim().length === 0) {
    return {
      ok: false,
      response: envelopeError({
        code: "INVALID_REPLY",
        message: "Reply text is required",
        status: 400,
      }),
    };
  }
  const trimmed = raw.trim();
  if (trimmed.length > MAX_REPLY_LENGTH) {
    return {
      ok: false,
      response: envelopeError({
        code: "INVALID_REPLY_LENGTH",
        message: `Reply must be ${MAX_REPLY_LENGTH} characters or fewer`,
        status: 400,
      }),
    };
  }
  return { ok: true, text: trimmed };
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

  // Create a reply. Rejects if a reply already exists — partner should
  // PATCH instead (the UI hides the Reply button once `reply` is set,
  // so this is defence-in-depth).
  http.post("/api/v1/reviews/:id/reply", async ({ params, request }) => {
    await delay(300);
    const idx = mockReviews.findIndex((r) => r.id === (params.id as string));
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Review not found",
        status: 404,
      });
    }
    if (mockReviews[idx].reply) {
      return envelopeError({
        code: "ALREADY_REPLIED",
        message: "You've already replied to this review. Edit it instead.",
        status: 409,
      });
    }
    const body = (await request.json()) as ReplyBody;
    const validated = validateReplyText(body.text);
    if (!validated.ok) return validated.response;
    const reply: ReviewReply = {
      text: validated.text,
      createdAt: new Date().toISOString(),
    };
    mockReviews[idx] = { ...mockReviews[idx], reply };
    return envelope<Review>(mockReviews[idx], { status: 201 });
  }),

  // Edit an existing reply. 404 if there's nothing to edit.
  http.patch("/api/v1/reviews/:id/reply", async ({ params, request }) => {
    await delay(300);
    const idx = mockReviews.findIndex((r) => r.id === (params.id as string));
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Review not found",
        status: 404,
      });
    }
    const existingReply = mockReviews[idx].reply;
    if (!existingReply) {
      return envelopeError({
        code: "NO_REPLY",
        message: "No reply to edit",
        status: 404,
      });
    }
    const body = (await request.json()) as ReplyBody;
    const validated = validateReplyText(body.text);
    if (!validated.ok) return validated.response;
    const reply: ReviewReply = {
      ...existingReply,
      text: validated.text,
      updatedAt: new Date().toISOString(),
    };
    mockReviews[idx] = { ...mockReviews[idx], reply };
    return envelope<Review>(mockReviews[idx]);
  }),

  // Remove an existing reply. 204 on success. 404 if there's nothing
  // to delete (defensive — the UI hides the trash on un-replied rows).
  http.delete("/api/v1/reviews/:id/reply", async ({ params }) => {
    await delay(300);
    const idx = mockReviews.findIndex((r) => r.id === (params.id as string));
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Review not found",
        status: 404,
      });
    }
    if (!mockReviews[idx].reply) {
      return envelopeError({
        code: "NO_REPLY",
        message: "No reply to delete",
        status: 404,
      });
    }
    const next: Review = { ...mockReviews[idx] };
    delete next.reply;
    mockReviews[idx] = next;
    return envelopeNoContent();
  }),
];
