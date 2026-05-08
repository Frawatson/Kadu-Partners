/**
 * Reviews list — integration tests against the real MSW reviews
 * handler. Snapshot/restore mockReviews between tests because PR-8B
 * will mutate it; PR-8A doesn't but the pattern keeps test order
 * independent.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { setupServer } from "msw/node";
import { ReviewsPage } from "./reviews-page";
import {
  computeReviewSummary,
  reviewsHandlers,
} from "@/mocks/handlers/reviews";
import { mockReviews } from "@/mocks/data";
import type { Review } from "@/types/review";

const server = setupServer(...reviewsHandlers);

const SNAPSHOT: Review[] = JSON.parse(JSON.stringify(mockReviews)) as Review[];

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockReviews.length = 0;
  for (const r of SNAPSHOT) {
    mockReviews.push(JSON.parse(JSON.stringify(r)) as Review);
  }
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage(initialEntries: string[] = ["/reviews"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/reviews" element={<ReviewsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("ReviewsPage", () => {
  it("renders the title + subtitle", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /reviews/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/see what customers say/i)).toBeInTheDocument();
  });

  it("loads + renders the aggregate average + total", async () => {
    // 12 fixture reviews → ratings sum=46, average 3.833 → rounds to 3.8.
    const expected = computeReviewSummary(SNAPSHOT);
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByText(expected.average.toFixed(1)),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText(`${expected.total} reviews`),
    ).toBeInTheDocument();
  });

  it("renders one bar per star bucket with the correct count", async () => {
    const expected = computeReviewSummary(SNAPSHOT);
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByLabelText("Rating summary"),
      ).toBeInTheDocument();
    });
    const card = screen.getByLabelText("Rating summary");
    for (const star of [1, 2, 3, 4, 5] as const) {
      const count = expected.distribution[star];
      const noun = count === 1 ? "review" : "reviews";
      const starWord = star === 1 ? "star" : "stars";
      expect(
        within(card).getByLabelText(
          `${count} ${noun} with ${star} ${starWord}`,
        ),
      ).toBeInTheDocument();
    }
  });

  it("renders the first page (10 rows) of reviews", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByRole("list", { name: /reviews/i })).toBeInTheDocument();
    });
    const list = screen.getByRole("list", { name: /reviews/i });
    expect(within(list).getAllByRole("listitem")).toHaveLength(10);
  });

  it("orders rows newest-first (rev-001 first, rev-010 last on page 1)", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("James K.")).toBeInTheDocument();
    });
    const articles = screen.getAllByRole("article");
    // Newest fixture row is rev-001 (James K., 2026-04-21).
    expect(within(articles[0]).getByText("James K.")).toBeInTheDocument();
    // 10th row of page 1 is rev-010 (Joseph T., 2026-04-11).
    expect(within(articles[9]).getByText("Joseph T.")).toBeInTheDocument();
  });

  it("paginates — page 2 shows the remaining rows", async () => {
    renderPage(["/reviews?page=2"]);
    await waitFor(() => {
      expect(screen.getByRole("list", { name: /reviews/i })).toBeInTheDocument();
    });
    const list = screen.getByRole("list", { name: /reviews/i });
    // 12 total → 10 on page 1, 2 on page 2.
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("filters by rating via the dropdown — list updates, summary stays", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText(/filter reviews by rating/i)).toBeInTheDocument();
    });

    await user.selectOptions(
      screen.getByLabelText(/filter reviews by rating/i),
      "5",
    );

    // 5-star reviewers in fixture: James K., Rebecca M., John D., David K., Mary S. → 5 rows.
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    });
    // Aggregate card stays computed off the unfiltered list.
    const expected = computeReviewSummary(SNAPSHOT);
    expect(
      screen.getByText(expected.average.toFixed(1)),
    ).toBeInTheDocument();
  });

  it("renders the no-match empty state when the filter has no rows", async () => {
    // Drop all 1-star rows from the fixture so the filter result is empty.
    for (let i = mockReviews.length - 1; i >= 0; i--) {
      if (mockReviews[i].rating === 1) mockReviews.splice(i, 1);
    }
    renderPage(["/reviews?rating=1"]);
    await waitFor(() => {
      expect(
        screen.getByText(/no reviews match this filter/i),
      ).toBeInTheDocument();
    });
  });

  it("renders the no-reviews empty state when there are no rows at all", async () => {
    mockReviews.length = 0;
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/no reviews yet/i)).toBeInTheDocument();
    });
    // Average renders as 0.0 when there are no reviews.
    expect(screen.getByText("0.0")).toBeInTheDocument();
  });

  it("ignores garbage `?rating=` values and shows everything", async () => {
    renderPage(["/reviews?rating=abc"]);
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    });
  });

  it("renders an existing reply read-only on the list (PR-8B adds the controls)", async () => {
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByText(/glad we could get you in and out quickly/i),
      ).toBeInTheDocument();
    });
    expect(screen.getByText(/reply from your shop/i)).toBeInTheDocument();
  });

  it("surfaces a server error inline (e.g. 500)", async () => {
    const { http, HttpResponse } = await import("msw");
    server.use(
      http.get("/api/v1/reviews", () =>
        HttpResponse.json(
          {
            error: {
              code: "SERVER_ERROR",
              message: "We had a problem loading reviews.",
              retryable: true,
            },
            meta: { requestId: "x", serverTime: new Date().toISOString() },
          },
          { status: 500 },
        ),
      ),
    );
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByText(/we had a problem loading reviews/i),
      ).toBeInTheDocument();
    });
  });
});

describe("computeReviewSummary", () => {
  it("returns zero everything for an empty list", () => {
    const summary = computeReviewSummary([]);
    expect(summary).toEqual({
      average: 0,
      total: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
  });

  it("rounds the average to one decimal", () => {
    // 4, 5, 5 → average 4.666… → rounds to 4.7
    const summary = computeReviewSummary([
      { id: "a", rating: 4, reviewerName: "A", comment: "", createdAt: "" },
      { id: "b", rating: 5, reviewerName: "B", comment: "", createdAt: "" },
      { id: "c", rating: 5, reviewerName: "C", comment: "", createdAt: "" },
    ]);
    expect(summary.average).toBe(4.7);
    expect(summary.total).toBe(3);
    expect(summary.distribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 });
  });
});
