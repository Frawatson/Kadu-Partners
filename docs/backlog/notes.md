# Notes & Observations

Non-actionable context, strong points to preserve, and small things to keep in mind during feature build-out.

---

## What's working well — preserve as the codebase grows

- **TypeScript strict mode is on**, including `noUnusedLocals`. Don't loosen this for convenience.
- **ESLint with `react-hooks` + SonarJS** is a strong baseline. The cognitive-complexity rule will keep page files honest.
- **Playwright + axe-core** is wired up and the login spec passes. Extend, don't replace.
- **Tailwind brand tokens** are centralised in `src/index.css`. Keep new colors there rather than inlining hex.
- **Money helpers (`src/lib/money.ts`)** are isolated. Don't sprinkle `Intl.NumberFormat` calls in pages.
- **Separate `tsconfig.node.json`** for build configs means the app's `tsconfig.json` stays browser-only.
- **MSW is set up to be opt-out via env**, so the dev server defaults to mocked APIs.

## Architectural assumptions worth verifying with backend

- **Envelope shape:** the api-client expects `{ meta, data }` for some endpoints and raw bodies for others. Confirm with the backend which endpoints wrap responses and update H2 accordingly.
- **Error shape:** the client maps to `AppError` with `{ status, code, message }`. Confirm `code` is a stable enum the backend will preserve.
- **Refresh-token rotation:** C3's fix only matters if the backend rotates on refresh. Confirm the rotation policy.
- **Locale & currency:** confirm Liberia/LRD vs. en-US/USD before L4 lands.

## Behavioural details that look intentional

- **`StrictMode` + `useEffect(hydrate)` is fine today** because `hydrate()` only reads from localStorage. It will become double-write-unsafe if `setSession` ever runs inside an effect. Keep `setSession` out of effects.
- **`PartnersLayout` re-mount of the boundary on `pathname` change** is intentional reset behaviour (see H5). If you keep this, leave a comment noting the trade-off.

## Mock-server quirks to remember

- The login handler in `src/mocks/handlers/auth.ts` does not actually validate credentials. Any 8+ char password logs you in as the canonical mock partner. H7 covers tightening this; until then, e2e tests must not rely on "wrong password" behaviour.
- The handler returns `401 INVALID_CREDENTIALS` for short passwords; semantically that should be `422 VALIDATION_ERROR`. Worth fixing when porting handlers to match the real backend shapes.
- Only `/auth/*` is mocked. As feature work begins, every new query against another path will silently fall through MSW and hit the real (likely empty) base URL — be prepared to add handlers in lock-step with feature pages.

## Tooling additions worth considering when convenient

- **`@axe-core/react`** in dev mode would surface a11y issues at runtime, complementing the Playwright pass.
- **`depcheck`** as a periodic check (or pre-commit) would prevent the L7 situation recurring.
- **A `tsc --noEmit -p tsconfig.json` step in CI** separate from `vite build` is faster on PRs and catches type regressions earlier.
- **`zod`** (or similar) at the API boundary would let H2's typed helper validate envelopes at runtime, not just at compile time.

## Things deliberately not in this backlog

These came up during review but don't belong as standalone tickets:

- **Routing structure** is fine as-is for now; revisit when the Figma roadmap lands and we know which feature areas need nested routes.
- **State management library choice** (Zustand vs. Redux vs. context) — current Zustand setup is appropriate; no change needed.
- **`recharts` vs. alternatives** — defer until charting is actually required by a feature.
- **Component library decision (Radix vs. shadcn vs. custom)** — Radix is already a dep and is the right call for M2/M10. We don't need a wider migration.

## Open questions for the user

1. Will the backend support cookie-based refresh tokens (C2), or is localStorage required for the foreseeable future?
2. Is "Returns" in scope for the first build (M9), or should the file be removed?
3. Is the canonical test partner "Emmanuel Kollie" (mock) or "Miatta Konneh" (doc)? (H7)
4. What currency / locale should `formatCents` default to once Liberia ships? (L4)
5. Is search in the topbar (M3) and notifications (M4) part of the Figma roadmap, or should they be removed until then?

Hold these alongside the Figma walkthrough — the answers will shape several of the High/Medium tickets above.
