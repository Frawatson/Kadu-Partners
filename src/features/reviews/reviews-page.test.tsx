/**
 * Reviews list — integration tests against the real MSW reviews
 * handler. Snapshot/restore mockReviews between cases because the
 * reply lifecycle handler mutates them in place.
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
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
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

// ─── Page header + KPI row ──────────────────────────────────────────────────

describe("ReviewsPage — header + KPIs", () => {
  it("renders the title + subtitle", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /reviews/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/monitor and respond to customer feedback/i),
    ).toBeInTheDocument();
  });

  it("renders the four KPI cards with computed values", async () => {
    const expected = computeReviewSummary(SNAPSHOT);
    renderPage();
    await waitFor(() =>
      expect(screen.getByText(/^Average Rating$/i)).toBeInTheDocument(),
    );
    // Average is rendered twice (KPI card + distribution card) — both
    // are intended.
    expect(
      screen.getAllByText(expected.average.toFixed(1)).length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/^Total Reviews$/i)).toBeInTheDocument();
    // "Positive" label appears in BOTH the KPI card and per-row
    // sentiment pills, so verify ≥ 1 instance + the unique pct value.
    expect(screen.getAllByText(/^Positive$/i).length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText(`${expected.positiveRate}%`),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Response Rate$/i)).toBeInTheDocument();
    expect(
      screen.getByText(`${expected.responseRate}%`),
    ).toBeInTheDocument();
  });

  it("renders the rating distribution card with one bar per bucket", async () => {
    const expected = computeReviewSummary(SNAPSHOT);
    renderPage();
    await waitFor(() =>
      expect(screen.getByLabelText(/rating distribution/i)).toBeInTheDocument(),
    );
    const card = screen.getByLabelText(/rating distribution/i);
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
});

// ─── List body — page 1 / pagination / ordering ────────────────────────────

describe("ReviewsPage — list body", () => {
  it("renders the first page (10 rows) of reviews", async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("list", { name: /reviews/i })).toBeInTheDocument(),
    );
    const list = screen.getByRole("list", { name: /reviews/i });
    expect(within(list).getAllByRole("listitem")).toHaveLength(10);
  });

  it("orders rows newest-first by default", async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("James K.")).toBeInTheDocument(),
    );
    const articles = screen.getAllByRole("article");
    expect(within(articles[0]).getByText("James K.")).toBeInTheDocument();
    expect(within(articles[9]).getByText("Joseph T.")).toBeInTheDocument();
  });

  it("paginates — page 2 shows the remaining rows", async () => {
    renderPage(["/reviews?page=2"]);
    await waitFor(() =>
      expect(screen.getByRole("list", { name: /reviews/i })).toBeInTheDocument(),
    );
    const list = screen.getByRole("list", { name: /reviews/i });
    // 12 fixtures → 10 on page 1, 2 on page 2.
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });

  it("renders the order reference + sentiment pill on each row", async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("James K.")).toBeInTheDocument(),
    );
    // James K. is rev-001, rating 5, orderReference MAT-2026-0042.
    const article = screen.getByText("James K.").closest("article");
    if (!article) throw new Error("expected James's article");
    expect(within(article).getByText(/order #mat-2026-0042/i)).toBeInTheDocument();
    expect(within(article).getByText(/^positive$/i)).toBeInTheDocument();
  });
});

// ─── Sentiment tabs ────────────────────────────────────────────────────────

describe("ReviewsPage — sentiment tabs", () => {
  it("filters by sentiment — Positive shows only 4★+ rows", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /^positive$/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("tab", { name: /^positive$/i }));

    // SNAPSHOT: 5★×5 + 4★×3 = 8 positive rows. All fit on page 1.
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(8);
    });
  });

  it("filters by Negative — only 1★/2★ rows", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /^negative$/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("tab", { name: /^negative$/i }));

    // SNAPSHOT: 1★×1 (Faith N.) + 2★×1 (Patience G.) = 2 rows.
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    });
  });

  it("Not replied tab badge shows the unreplied count", async () => {
    const expected = computeReviewSummary(SNAPSHOT);
    renderPage();
    await waitFor(() => {
      const tab = screen.getByRole("tab", { name: /not replied/i });
      expect(within(tab).getByText(String(expected.unrepliedCount))).toBeInTheDocument();
    });
  });

  it("Not replied tab filters to rows without a reply", async () => {
    const expected = computeReviewSummary(SNAPSHOT);
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: /not replied/i })).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("tab", { name: /not replied/i }));

    // First page should show min(unrepliedCount, 10) rows.
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(
        Math.min(expected.unrepliedCount, 10),
      );
    });
  });

  it("ignores garbage `?filter=` values and shows everything", async () => {
    renderPage(["/reviews?filter=bogus"]);
    await waitFor(() => {
      const list = screen.getByRole("list", { name: /reviews/i });
      expect(within(list).getAllByRole("listitem")).toHaveLength(10);
    });
  });
});

// ─── Sort dropdown ─────────────────────────────────────────────────────────

describe("ReviewsPage — sort dropdown", () => {
  it("Highest Rated brings 5★ rows to the top", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByLabelText(/sort reviews/i)).toBeInTheDocument(),
    );

    await user.selectOptions(
      screen.getByLabelText(/sort reviews/i),
      "highest",
    );

    // First row must be a 5★ review. James K. (5★, newest 5★) wins
    // ties among 5★ rows by date, and is the newest 5★ in fixtures.
    await waitFor(() => {
      const articles = screen.getAllByRole("article");
      expect(within(articles[0]).getByText(/^positive$/i)).toBeInTheDocument();
    });
  });

  it("Lowest Rated brings 1★ rows to the top", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByLabelText(/sort reviews/i)).toBeInTheDocument(),
    );

    await user.selectOptions(
      screen.getByLabelText(/sort reviews/i),
      "lowest",
    );

    await waitFor(() => {
      const articles = screen.getAllByRole("article");
      // Faith N. is the only 1★ → first row.
      expect(within(articles[0]).getByText("Faith N.")).toBeInTheDocument();
    });
  });
});

// ─── Empty + error states ──────────────────────────────────────────────────

describe("ReviewsPage — empty + error states", () => {
  it("renders the no-match empty state when the filter has no rows", async () => {
    // Drop all 1-star and 2-star rows so Negative has no matches.
    for (let i = mockReviews.length - 1; i >= 0; i--) {
      if (mockReviews[i].rating <= 2) mockReviews.splice(i, 1);
    }
    renderPage(["/reviews?filter=negative"]);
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
    // Average renders 0.0 in both the KPI card and the distribution
    // card; verify ≥ 1 instance exists.
    expect(screen.getAllByText("0.0").length).toBeGreaterThanOrEqual(1);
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
    await waitFor(() =>
      expect(
        screen.getByText(/we had a problem loading reviews/i),
      ).toBeInTheDocument(),
    );
  });
});

// ─── Reply lifecycle (PR-8B) ───────────────────────────────────────────────

describe("ReviewsPage — reply lifecycle", () => {
  function findRowByName(name: string): HTMLElement {
    const heading = screen.getByText(name);
    const article = heading.closest("article");
    if (!article) throw new Error(`expected article for ${name}`);
    return article;
  }

  it("shows the Reply button on un-replied rows only", async () => {
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Moses T.")).toBeInTheDocument(),
    );
    // Moses T. (rev-002) has no reply.
    const moses = findRowByName("Moses T.");
    expect(
      within(moses).getByRole("button", { name: /^reply$/i }),
    ).toBeInTheDocument();
    // James K. (rev-001) already replied.
    const james = findRowByName("James K.");
    expect(
      within(james).queryByRole("button", { name: /^reply$/i }),
    ).not.toBeInTheDocument();
    expect(
      within(james).getByRole("button", { name: /edit reply to james k/i }),
    ).toBeInTheDocument();
  });

  it("renders an existing reply inside a 'Your Reply' block", async () => {
    renderPage();
    await waitFor(() =>
      expect(
        screen.getByText(/glad we could get you in and out quickly/i),
      ).toBeInTheDocument(),
    );
    expect(screen.getAllByText(/your reply/i).length).toBeGreaterThan(0);
  });

  it("posts a reply, the row swaps to the reply block + Edit/Delete", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Moses T.")).toBeInTheDocument(),
    );

    const moses = findRowByName("Moses T.");
    await user.click(within(moses).getByRole("button", { name: /^reply$/i }));
    await user.type(
      within(moses).getByLabelText(/reply text/i),
      "Thanks Moses — we'll add better signage.",
    );
    await user.click(within(moses).getByRole("button", { name: /post reply/i }));

    // Wait for the form to close + the Edit-reply button (only renders
    // inside the read-only ReplyBlock).
    await waitFor(
      () => {
        const row = findRowByName("Moses T.");
        expect(
          within(row).getByRole("button", { name: /edit reply to moses t/i }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    const updatedRow = findRowByName("Moses T.");
    expect(
      within(updatedRow).getByText(/thanks moses — we'll add better signage/i),
    ).toBeInTheDocument();
    expect(mockReviews.find((r) => r.id === "rev-002")?.reply?.text).toBe(
      "Thanks Moses — we'll add better signage.",
    );
  });

  it("Cancel closes the form without posting a reply", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Moses T.")).toBeInTheDocument(),
    );
    const moses = findRowByName("Moses T.");
    await user.click(within(moses).getByRole("button", { name: /^reply$/i }));
    await user.type(within(moses).getByLabelText(/reply text/i), "draft");
    await user.click(within(moses).getByRole("button", { name: /^cancel$/i }));

    expect(within(moses).queryByLabelText(/reply text/i)).not.toBeInTheDocument();
    expect(
      within(moses).getByRole("button", { name: /^reply$/i }),
    ).toBeInTheDocument();
    expect(
      mockReviews.find((r) => r.id === "rev-002")?.reply,
    ).toBeUndefined();
  });

  it("Edit pre-fills the form, saves, and renders an (edited) badge", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("James K.")).toBeInTheDocument(),
    );

    const james = findRowByName("James K.");
    await user.click(
      within(james).getByRole("button", { name: /edit reply to james k/i }),
    );
    const textarea = within(james).getByLabelText(/reply text/i);
    expect(textarea).toHaveValue(
      "Thanks James — glad we could get you in and out quickly!",
    );
    await user.clear(textarea);
    await user.type(textarea, "Thanks James — see you next time!");
    await user.click(within(james).getByRole("button", { name: /save reply/i }));

    await waitFor(
      () => {
        const row = findRowByName("James K.");
        expect(within(row).getByText(/\(edited\)/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(
      mockReviews.find((r) => r.id === "rev-001")?.reply?.updatedAt,
    ).toBeTruthy();
  });

  it("Delete → confirm → reply disappears and Reply button reappears", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("James K.")).toBeInTheDocument(),
    );

    const james = findRowByName("James K.");
    await user.click(
      within(james).getByRole("button", { name: /delete reply to james k/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /delete your reply\?/i,
    });
    await user.click(within(dialog).getByRole("button", { name: /yes, delete/i }));

    await waitFor(
      () => {
        const row = findRowByName("James K.");
        expect(
          within(row).queryByText(/your reply/i),
        ).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(
      within(findRowByName("James K.")).getByRole("button", { name: /^reply$/i }),
    ).toBeInTheDocument();
    expect(mockReviews.find((r) => r.id === "rev-001")?.reply).toBeUndefined();
  });
});

// ─── Summary unit cases ────────────────────────────────────────────────────

describe("computeReviewSummary", () => {
  it("returns zero everything for an empty list", () => {
    const summary = computeReviewSummary([]);
    expect(summary).toEqual({
      average: 0,
      total: 0,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      positiveRate: 0,
      responseRate: 0,
      unrepliedCount: 0,
    });
  });

  it("rounds the average, computes positiveRate + responseRate", () => {
    // 4, 5, 5 → avg 4.666… → 4.7. All positive (rating ≥ 4) → 100%.
    // 1 reply → responseRate = 33%. Unreplied = 2.
    const summary = computeReviewSummary([
      {
        id: "a",
        rating: 4,
        reviewerName: "A",
        comment: "",
        createdAt: "2026-04-01",
      },
      {
        id: "b",
        rating: 5,
        reviewerName: "B",
        comment: "",
        createdAt: "2026-04-02",
        reply: { text: "thx", createdAt: "2026-04-02" },
      },
      {
        id: "c",
        rating: 5,
        reviewerName: "C",
        comment: "",
        createdAt: "2026-04-03",
      },
    ]);
    expect(summary.average).toBe(4.7);
    expect(summary.total).toBe(3);
    expect(summary.distribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 });
    expect(summary.positiveRate).toBe(100);
    expect(summary.responseRate).toBe(33);
    expect(summary.unrepliedCount).toBe(2);
  });
});
