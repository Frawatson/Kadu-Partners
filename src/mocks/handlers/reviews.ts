/**
 * Reviews handlers — list and reply.
 *
 * Phase 8 (Reviews) is the consumer. Stub data only — no Review type
 * exists yet; Phase 8 should add `src/types/review.ts` and replace the
 * inline shape below.
 *
 * NOTE(backend-shape): paths, filtering, and pagination are guesses.
 */

import { http, delay } from "msw";
import { envelope, envelopeError } from "@/mocks/envelope";

interface MockReview {
  id: string;
  rating: number; // 1–5
  reviewerName: string;
  comment: string;
  createdAt: string;
  reply?: { text: string; createdAt: string };
}

const mockReviews: MockReview[] = [
  {
    id: "rev-001",
    rating: 5,
    reviewerName: "James K.",
    comment: "Got my plumbing parts fast. Pickup was easy.",
    createdAt: "2026-04-21T11:00:00Z",
  },
  {
    id: "rev-002",
    rating: 4,
    reviewerName: "Moses T.",
    comment: "Good wire stock — shop was a bit tricky to find.",
    createdAt: "2026-04-19T15:00:00Z",
  },
];

interface ReplyBody {
  text: string;
}

export const reviewsHandlers = [
  http.get("/api/v1/reviews", async () => {
    await delay(150);
    return envelope<MockReview[]>(mockReviews);
  }),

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
    const updated: MockReview = {
      ...review,
      reply: { text: body.text.trim(), createdAt: new Date().toISOString() },
    };
    return envelope<MockReview>(updated);
  }),
];
