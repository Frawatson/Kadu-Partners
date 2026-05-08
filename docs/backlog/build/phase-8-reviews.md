# Phase 8 — Reviews (Scoped)

> **Goal:** Replace the Reviews placeholder with a real reviews list (aggregate rating + distribution, filter by stars, paginated rows) and let partners reply to / edit / delete their reply on each review.
>
> **Depends on:** Phase 4 (reviews are per-store). Phase 5's `KaduDialog` for the destructive delete-reply confirmation. Phase 6's `Pagination` component for the list footer.
>
> **Unblocks:** nothing structurally; can run after Phase 7.
>
> **Total effort:** ~7 hours, sliced into 2 PRs.

---

## Pre-flight discoveries

The phase doc lists 2 Figma frames. **Figma MCP is rate-limited** at PR-start (same blocker hit during PR-7B/7C scoping); both frames are described below from the existing handler shape + earlier-phase conventions. Pull them at PR-start when the limit resets to lock pixel detail.

| Frame | Decoded as | Notes |
|---|---|---|
| `1258:20332` | **Reviews list** | Header + aggregate card (large average + star row + total count + 5 distribution bars per star). Toolbar with rating filter (chips or dropdown). List of review rows: reviewer (avatar / initials + name) · date · star row · comment · "Reply" CTA. Pagination footer. |
| `1501:10320` | **Reply to a review** | Either an inline reply form expanding under the review row, or a focused detail view. Most-likely inline form based on the conversational shape of the screen name. Includes textarea + Cancel / Post buttons; existing replies render indented under the review with Edit / Delete controls for the partner's own reply. |

> Pull both frames at PR-8A start to confirm the aggregate card layout (distribution bar styling), the filter UI (chips vs. dropdown), and the avatar treatment (image vs. initials). Scope decisions below stand independent of pixel-level details.

### ✅ Already in place

- **Route** `/reviews` wired in [src/routes/index.tsx](../../../src/routes/index.tsx) and rendered inside `PartnersLayout`.
- **Sidebar entry** "Reviews" with `Star` icon in [src/layouts/partners-layout.tsx](../../../src/layouts/partners-layout.tsx).
- **Placeholder page** at [src/features/reviews/reviews-page.tsx](../../../src/features/reviews/reviews-page.tsx) (replaceable).
- **MSW handlers** registered in [src/mocks/handlers/reviews.ts](../../../src/mocks/handlers/reviews.ts):
  - `GET /api/v1/reviews` — returns the array of mock reviews. **No pagination, filtering, or summary aggregation yet.**
  - `POST /api/v1/reviews/:id/reply` — accepts `{ text }`, returns the updated review **but does not mutate `mockReviews`** (so a refetch wouldn't show the persisted reply). This is a real bug — fix in PR-8B.
- **2 mock reviews** (`rev-001`, `rev-002`) declared inline in the handler file with shape `{ id, rating, reviewerName, comment, createdAt, reply? }`.
- **Dashboard already exposes** `kpis.rating` (4.8) + `kpis.reviewCount` (43) at [src/mocks/handlers/dashboard.ts](../../../src/mocks/handlers/dashboard.ts) — hardcoded constants, not derived from `mockReviews`. Phase 8 doesn't unify these (out of scope); flag that the real backend should compute one and reuse.
- **`Pagination` primitive** at [src/features/catalog/components/pagination.tsx](../../../src/features/catalog/components/pagination.tsx). Already shared with the wallet transactions table — extend to reviews.
- **`EmptyState`** primitive at [src/components/ui/empty-state.tsx](../../../src/components/ui/empty-state.tsx) for the no-reviews state.
- **`KaduDialog` + `KaduConfirmDialog`** (PR-5B) for the destructive "delete reply" confirmation.
- **`formatDateTime` / relative-time helpers** in [src/lib/utils.ts](../../../src/lib/utils.ts) for the review timestamp.
- **Snapshot/restore test pattern** established in PR-7B/PR-7C — mirror it for the reply mutations in PR-8B.

### ❌ Real work

1. **No `Review` type yet.** Handler comment explicitly flags this. Add [src/types/review.ts](../../../src/types/review.ts) with `Review`, `ReviewReply`, `ReviewSummary`, `RatingDistribution` and replace the inline `MockReview` shape.
2. **Mock data lives inside the handler file.** Move to [src/mocks/data/index.ts](../../../src/mocks/data/index.ts) as `mockReviews` so tests can snapshot/restore (matching the PR-7C wallet pattern).
3. **GET handler can't paginate, filter, or aggregate.** Extend to `?page=&pageSize=&rating=`; response shape becomes `{ rows, summary, total, page, pageSize }` so the page renders from a single fetch.
4. **POST `/reply` doesn't persist.** Mutate `mockReviews[i].reply = {...}` in place.
5. **No `PATCH` / `DELETE` on `/reply`.** Add both for edit + un-reply.
6. **Reply textarea + edit / delete UI.** Inline under the review row.
7. **Aggregate header card.** Average + star row + total + 5 distribution bars per star.
8. **Rating filter** (chips or dropdown) — server-side via `?rating=`.
9. **Empty state** when zero reviews on file (or zero matching the active filter).

### 🤔 Decisions to make up front

1. **Type names.** `Review`, `ReviewReply`, `ReviewSummary`, `RatingDistribution = Record<1|2|3|4|5, number>`. Ratings are integers 1–5; type as `1 | 2 | 3 | 4 | 5` (literal union) so the distribution map and filter chip set stay exhaustive.
2. **Aggregate computation.** Compute `summary` server-side in the MSW handler from `mockReviews`. The page never recomputes; it trusts the response so swapping in a real backend is one substitution.
3. **Single fetch.** Aggregate the summary into the same response as the list. Paying one round-trip per page keeps the loading state simple and avoids inconsistency between two queries.
4. **Filter UI.** Default to a small dropdown ("All ratings / 5 stars / 4 stars / …"). If Figma shows the distribution bars themselves as clickable, swap to that — the dropdown is the safe baseline.
5. **Filter semantics.** `?rating=N` is a single-rating exact match. Multi-select (`?ratings=4,5`) is overkill for v1.
6. **Reply API surface.** `POST /:id/reply` (create), `PATCH /:id/reply` (edit), `DELETE /:id/reply` (remove). Reject POST when a reply already exists (`409 ALREADY_REPLIED`); the page should send PATCH for edit, not retry POST.
7. **One reply per review.** Real platforms occasionally allow threaded replies — out of scope. The schema models a single reply via `reply?: ReviewReply`.
8. **Reply edit window.** Real apps often lock edits after N days; defer. Partner can edit / delete forever in v1.
9. **Reply form placement.** Inline form expanding under the review row when the partner clicks "Reply". This matches the conversational screen flow and keeps the user on `/reviews` (no detail route needed).
10. **Reviewer avatar.** Mock data has no avatar URL; render a colored circle with initials (first letter of `reviewerName`). Add an optional `avatarUrl?: string` field to the type so a future backend can populate it.
11. **Per-review order context.** Mock reviews have no order linkage; designs may show "Reviewed: ORDER #MAT-..." but without the data we'd be inventing it. Defer; flag for designer.
12. **Date format.** Relative timestamp ("2d ago", "3w ago") under each review — matches conventional review-list UX. Use `formatDateTime` for absolute on hover (`title=`) so screen readers + power users get exact times.
13. **Pagination default.** `pageSize=10`. Mock fixtures need to grow to ~12+ rows so the pager actually renders during dev / tests.
14. **Empty states.** Two distinct copies: "No reviews yet" (zero rows in the store) vs. "No reviews match this filter" (rating filter active). Same `EmptyState` primitive, different `description`.
15. **Loading + error states.** Match wallet pattern: spinner box during initial load, inline alert on error.
16. **Rating distribution bars.** Each bar's width = `count / max(1, max(distribution))`. Avoids divide-by-zero and lets the largest bar always render full-width even when total counts are tiny.

---

## Cross-refs to audit backlog

No audit items touched in Phase 8. (The dashboard/reviews aggregate-rating duplication is a backend concern, not a frontend audit item.)

---

## Recommended PR sequencing

| PR | Tickets | Effort | Touches |
|---|---|---|---|
| **PR-8A** | R8.1 (Reviews list + aggregate + filter + pagination) | ~4h | new `src/types/review.ts`, move mocks to `data/index.ts`, extend GET handler with pagination + filter + summary, replace `reviews-page.tsx`, new components (aggregate card, review row, filter dropdown). |
| **PR-8B** | R8.2 (Reply create / edit / delete) | ~3h | inline reply form on the review row, fix POST to mutate, add PATCH + DELETE handlers, destructive confirm for delete, integration tests for the reply lifecycle. |

PR-8A first because the type + handler shape are prerequisites for the reply UI's optimistic updates and tests. PR-8B is purely additive on top.

---

## Tickets — concrete scope

### R8.1 — Reviews list + aggregate header [PR-8A]
**Why:** the partner's primary entry into Reviews. Frame `1258:20332`.

**Concrete changes**
- New [src/types/review.ts](../../../src/types/review.ts):
  ```ts
  export type ReviewRating = 1 | 2 | 3 | 4 | 5;
  export interface ReviewReply {
    text: string;
    createdAt: string;
    updatedAt?: string;
  }
  export interface Review {
    id: string;
    rating: ReviewRating;
    reviewerName: string;
    avatarUrl?: string;
    comment: string;
    createdAt: string;
    reply?: ReviewReply;
  }
  export type RatingDistribution = Record<ReviewRating, number>;
  export interface ReviewSummary {
    average: number;        // rounded to 1 decimal
    total: number;
    distribution: RatingDistribution;
  }
  ```
- Move the inline `MockReview[]` out of the handler into `src/mocks/data/index.ts` as `mockReviews: Review[]`. Grow the fixture to **12 entries** spanning 1–5 stars with realistic Liberian first names + a mix of replied / un-replied so list, filter, and reply states all render meaningfully without flag toggling.
- Update [src/mocks/handlers/reviews.ts](../../../src/mocks/handlers/reviews.ts) `GET /reviews`:
  - Read `?page=` (default 1), `?pageSize=` (default 10), `?rating=` (1–5 or omitted = "all").
  - Compute `summary` from the **unfiltered** array (so the aggregate card stays stable as the user filters).
  - Filter rows by `rating` if set.
  - Sort newest-first by `createdAt`.
  - Paginate.
  - Return `{ rows: Review[], summary: ReviewSummary, total, page, pageSize }`.
- Replace [src/features/reviews/reviews-page.tsx](../../../src/features/reviews/reviews-page.tsx):
  - Page header: "Reviews" + subtitle ("See what customers say about your shop and reply where it matters.").
  - Aggregate card (`<ReviewSummaryCard>`):
    - Left side: average (large `4.6`) + star row (filled / half / empty) + `"{total} reviews"`.
    - Right side: 5 distribution rows (`★★★★★ ▮▮▮▮▮▮▮▮ 23`).
  - Toolbar: rating dropdown ("All ratings / 5 stars / 4 stars / …") — filter state lives in the URL via `useSearchParams` (`?rating=N`).
  - List body: one `<ReviewRow>` per review.
  - Footer: existing `Pagination` component.
  - Empty states: distinct copies for "no reviews yet" vs. "no reviews match this filter".
- TanStack Query key: `["reviews", { page, rating }]`. Stale-time default; refetch on filter / page change.
- New components under `src/features/reviews/components/`:
  - `review-summary-card.tsx` — aggregate header.
  - `review-row.tsx` — single row with avatar (initials), name, date, star row, comment, reply slot (rendered by PR-8B; row exposes a `replySlot` prop or `children`).
  - `rating-stars.tsx` — small reusable star row (filled count vs. total). Useful for both the aggregate and per-row.
  - `rating-filter.tsx` — dropdown bound to `useSearchParams`.

**Acceptance**
- Visual diff vs. `1258:20332` within 4px (after the Figma frame is pulled).
- Aggregate average matches `Σrating / total` (rounded to 1 decimal).
- Distribution counts sum to `total`.
- Rating dropdown updates the URL + the visible rows; the aggregate card stays unchanged across filter changes.
- Pagination works against the mock fixture (12 rows × `pageSize=10` → 2 pages).
- Empty states render the right copy for the right zero-state.
- Initial-load spinner + inline error alert behave like wallet/orders.

**Effort:** ~4h.

---

### R8.2 — Reply: create / edit / delete [PR-8B]
**Why:** lets the partner respond. Frame `1501:10320`.

**Concrete changes**
- Fix `POST /api/v1/reviews/:id/reply` in [src/mocks/handlers/reviews.ts](../../../src/mocks/handlers/reviews.ts):
  - Reject if `review.reply` already exists (`409 ALREADY_REPLIED`).
  - **Mutate `mockReviews[i].reply` in place** so a subsequent GET shows the persisted reply (current handler doesn't, which is the actual bug behind R8.2 not working end-to-end).
- New `PATCH /api/v1/reviews/:id/reply` — overwrite `reply.text` + bump `reply.updatedAt`.
- New `DELETE /api/v1/reviews/:id/reply` — `delete review.reply` (remove the field) and 204.
- Component changes in `review-row.tsx`:
  - When `review.reply` exists: render an indented "Reply from your shop" block with `reply.text` + relative timestamp + Edit / Delete controls.
  - When no reply yet: render a "Reply" button. Clicking expands an inline form (textarea + Cancel + Post). Form is local state; submitting calls a mutation passed in from the page.
  - Edit reuses the same inline form, pre-filled with `reply.text`.
  - Delete opens `KaduConfirmDialog` (destructive variant: "Delete your reply?" / "Yes, delete").
- Mutations in `reviews-page.tsx` (or extracted into a `useReviewReplyMutations` hook):
  - `createReply(reviewId, text)` → POST.
  - `updateReply(reviewId, text)` → PATCH.
  - `deleteReply(reviewId)` → DELETE.
  - Each invalidates `["reviews"]` on success so the list refetches with the persisted change. Errors surface inline on the row that initiated the mutation (small alert under the reply form).
- Reply text validation:
  - Required, trimmed length ≥ 1.
  - Soft cap at 2000 chars in the UI; server rejects > 2000 with `INVALID_REPLY_LENGTH`.
- Tests (integration, real MSW handler):
  - Snapshot/restore `mockReviews` between tests (PR-7C pattern).
  - Reply form renders only on un-replied rows.
  - POSTing a reply persists across an explicit `queryClient.invalidateQueries(["reviews"])` (i.e., the GET reflects the new reply).
  - Editing a reply updates the visible text.
  - Delete → confirm → reply disappears, "Reply" button reappears.
  - Server 409 on POSTing to an already-replied row surfaces inline.

**Acceptance**
- A partner can reply to a review, edit that reply, and delete it.
- The reply persists across a refetch (proves the mutate-in-place fix landed).
- Re-replying after a delete works (both `reply` and the "Reply" button reset cleanly).
- Visual diff vs. `1501:10320` within 4px.

**Effort:** ~3h.

---

## Risks & unknowns

1. **Frame designs not pulled** — Figma MCP rate-limited (same as PR-7B/7C). PR-8A + PR-8B both pull at PR-start to lock pixel detail. Layout decisions above (inline reply form, dropdown filter, distribution bars) are most-likely interpretations of the screen names; expect minor visual deltas.
2. **Aggregate rating duplicated with the dashboard** — `kpis.rating` + `kpis.reviewCount` in `dashboard.ts` are hardcoded constants and not derived from `mockReviews`. Phase 8 does not unify these (out of scope). The real backend will own the aggregate; flag for backend planning.
3. **No order context on reviews** — designs may show what was reviewed ("ORDER #MAT-..."). Mock data has no `orderId` / `productId` linkage. Defer; flag for designer to confirm whether v1 needs it.
4. **Reply edit window** — real apps often lock edits after N days. v1 allows unlimited edits; flag for product to set a policy before launch.
5. **Threaded replies / multi-reply** — out of scope. Schema is single `reply?: ReviewReply`.
6. **Avatar URLs** — type field added but mocks pass none; rendering falls through to initials. Real backend likely populates from the customer profile.
7. **Optimistic updates on reply** — PR-8B uses invalidate-and-refetch (matches PR-7C pattern). Brief flash on slow networks; acceptable for v1.
8. **MSW handler-shape change** is a breaking change for any code that already calls `GET /api/v1/reviews` — only the placeholder page does, and it doesn't read the response. Safe.
9. **Filter combinations not tested at the API level** — `?rating=` is the only filter. If the real backend introduces `?from=`/`?to=`/`?hasReply=` later, the type + handler grow. Flag.

---

## Designer questions to raise

1. Aggregate card layout — confirm the distribution bar styling (color, height, percent vs. count label).
2. Filter UI — chips next to the distribution rows, or a separate dropdown?
3. Reply UX — inline form expanding under the row, or a separate detail view / modal?
4. Reviewer avatar — image, initials circle, or both?
5. Per-review order context — does each review row reference the order or product?
6. Date format — relative ("2d ago") or absolute ("Apr 21, 2026")?
7. Reply edit window — does the partner have an indefinite edit window?
8. Empty-state illustration — does the design provide one?

---

## Definition of Done — Phase 8

- A partner can: see their aggregate rating + distribution, filter the list by stars, page through reviews, reply to a review, edit that reply, and delete it.
- `Review` / `ReviewReply` / `ReviewSummary` / `RatingDistribution` types exported from `src/types/review.ts`.
- `mockReviews` lives in `src/mocks/data/index.ts` and is snapshot/restore-friendly for tests.
- `npm run lint`, `npm test`, `npm run test:coverage`, `npm run build` all green.

## Delivered

- [x] PR-8A — Reviews list + aggregate header + rating filter + pagination (R8.1)
- [x] PR-8B — Reply create / edit / delete (R8.2) — **Phase 8 complete**
