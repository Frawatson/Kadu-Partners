# kadu-partners

Kadû Partners Web Portal — the React + Vite + TypeScript frontend for shop owners and managers.

> **Status:** UI-first scaffold. The login flow is functional end-to-end against MSW; every other route renders a `PlaceholderPage`. The Figma-driven build plan, with phases, screen inventories, and tickets, lives in [docs/backlog/build/](docs/backlog/build/README.md).

---

## Stack

| Tool | Version | Notes |
|---|---|---|
| React | 19 | |
| Vite | 7 | Dev server on port **3002** |
| TypeScript | 5 | Strict mode |
| Tailwind CSS | v4 | `@tailwindcss/vite` plugin, tokens in `src/index.css` |
| React Router | v7 | Nested layouts, `BrowserRouter` |
| TanStack Query | v5 | `staleTime` 30s, `retry` 2 |
| Zustand | v5 | Auth + active-location stores |
| MSW | v2 | All `/api/v1/*` requests mocked in dev |
| Axios | v1 | Bearer injection + envelope unwrap |
| Vitest + RTL | v4 | Unit tests (specs land in PR-0D) |
| Playwright + axe-core | v1 | E2E + accessibility |

---

## Getting started

```bash
# 1. Install dependencies (peer-dep tree requires --legacy-peer-deps today)
npm install --legacy-peer-deps

# 2. Configure local env (optional — defaults work for dev)
cp .env.example .env.local

# 3. Start dev server
npm run dev
# → http://localhost:3002
```

The MSW service worker (`public/mockServiceWorker.js`) is already committed, so no `msw init` step is needed on a fresh clone. If you ever upgrade the `msw` package and the worker shape drifts, regenerate with `npx msw init public/ --save`.

**No backend needed.** All `/api/v1/*` calls in dev are intercepted by MSW with mock data from [src/mocks/data/](src/mocks/data/index.ts).

### Test login

Navigate to `http://localhost:3002` — you land on the login page.

| Field | Value |
|---|---|
| Phone | `+231770001234` (Emmanuel Kollie — Monrovia Hardware & Supply) |
| Email | `info@monroviahardware.lr` (same partner) |
| Password | Any 8+ characters, e.g. `TestPass123` |

The current MSW handler does **not** verify the credential value — any 8+ char password logs you in as the canonical mock partner. Stricter validation is tracked in audit ticket [H7](docs/backlog/high.md#h7) and lands in Phase 1.

---

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Vite dev server on port 3002 |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | ESLint with SonarJS + react-hooks rules; `--max-warnings 0` |
| `npm run test` | Vitest single run (no specs yet — see PR-0D in [phase-0](docs/backlog/build/phase-0-foundation.md)) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Coverage report (thresholds disabled until specs land) |
| `npm run test:e2e` | Playwright end-to-end suite |
| `npm run test:e2e:ci` | Playwright with the GitHub reporter |

---

## Routes

| Path | Page | Status |
|---|---|---|
| `/login` | Login | ✅ Working (Email-or-Phone + password) |
| `/` | Redirects to `/dashboard` | — |
| `/dashboard` | Dashboard | 🔲 Placeholder |
| `/orders` | Orders | 🔲 Placeholder |
| `/catalog` | Catalog | 🔲 Placeholder |
| `/wallet` | Wallet | 🔲 Placeholder |
| `/shop-profile` | Shop Profile | 🔲 Placeholder |
| `/locations` | Locations | 🔲 Placeholder |
| `/reviews` | Reviews | 🔲 Placeholder |
| `/settings` | Settings | 🔲 Placeholder |

Phase build-out for every placeholder route lives in [docs/backlog/build/](docs/backlog/build/README.md).

---

## Project structure

```
src/
├── App.tsx                     # Root: hydrate auth, mount router
├── main.tsx                    # Bootstrap MSW → createRoot
├── index.css                   # Design tokens + Tailwind base + font faces
│
├── types/
│   ├── api.ts                  # ApiSuccessResponse / ApiErrorResponse / AppError
│   ├── partner.ts              # PartnerProfile, ShopLocation
│   ├── catalog.ts              # CatalogItem, CatalogCategory
│   ├── order.ts                # MaterialsOrder + 10-status lifecycle
│   └── wallet.ts               # WalletSummary, Transaction, PayoutMethod
│
├── stores/
│   ├── auth.store.ts           # Zustand: partner session, hydrate from localStorage
│   └── location.store.ts       # Zustand: active shop location
│
├── lib/
│   ├── api-client.ts           # Axios + Bearer + envelope unwrap + 401 refresh
│   ├── query-client.ts         # Shared TanStack QueryClient
│   ├── money.ts                # formatCents / parseToCents / centsToInputValue
│   └── utils.ts                # cn, formatDate, timeAgo, getInitials, truncate
│
├── mocks/
│   ├── browser.ts              # MSW worker setup
│   ├── data/index.ts           # Mock partner, locations, catalog, orders, wallet
│   └── handlers/
│       ├── auth.ts             # /auth/partner/{login,me,refresh,…}
│       └── index.ts            # Aggregated handler list
│
├── layouts/
│   ├── auth-layout.tsx         # Centered login shell
│   └── partners-layout.tsx     # Sidebar + topbar app shell
│
├── routes/
│   ├── index.tsx               # Route definitions
│   └── require-auth.tsx        # Auth guard
│
├── components/
│   ├── page-error-boundary.tsx # Render-error fallback for protected subtrees
│   ├── placeholder-page.tsx    # "Coming soon" stub for unbuilt routes
│   ├── ui.tsx                  # StatusBadge, PageHeader, Spinner, EmptyState, …
│   └── ui/
│       ├── kadu-logo.tsx
│       ├── kadu-pill-button.tsx
│       └── kadu-pill-input.tsx
│
└── features/
    ├── auth/login-page.tsx
    ├── catalog/catalog-page.tsx          # Placeholder
    ├── dashboard/dashboard-page.tsx      # Placeholder
    ├── orders/orders-page.tsx            # Placeholder
    ├── returns/returns-page.tsx          # Unrouted placeholder; Returns is an Orders tab in the design
    ├── reviews/reviews-page.tsx          # Placeholder
    ├── settings/settings-page.tsx        # Placeholder
    ├── shop-profile/shop-profile-page.tsx # Placeholder
    └── wallet/wallet-page.tsx            # Placeholder
```

---

## Auth model

Partners sign in with **email or phone + password** (not OTP) so multiple staff can share a tablet.

- **Dev / staging:** auth is mocked in the frontend. Any 8+ character password is accepted; the active mock partner is Emmanuel Kollie (above).
- **Production:** the backend endpoints under `/auth/partner/*` are not yet implemented. The api-client targets `/api/v1` by default (see `src/lib/api-client.ts`); MSW intercepts every request in dev so the Vite proxy to `localhost:3000` (in `vite.config.ts`) is a fallback only. In production builds, set `VITE_API_BASE_URL` to the deployed backend URL.

Tokens are stored in `localStorage` under `kadu_partners_access_token` and `kadu_partners_refresh_token`. On 401 the api-client attempts `/auth/partner/refresh`; on failure it clears storage and redirects to `/login`. Hardening (server-side hydrate validation, refresh-race fix, cookie-based refresh) is tracked in audit tickets [C1](docs/backlog/critical.md#c1)/[C2](docs/backlog/critical.md#c2)/[C3](docs/backlog/critical.md#c3).

---

## Design tokens

Tokens live in [src/index.css](src/index.css) under `:root` and are exposed to Tailwind via `@theme inline`.

| Token | Value | Usage |
|---|---|---|
| `--kadu-navy` / `--kadu-text` | `#01132b` | Primary brand & text |
| `--kadu-bg` | `#ececec` | Page background |
| `--kadu-white` | `#fcfbfb` | Surface / input fill |
| `--kadu-gray` / `--kadu-text-secondary` | `#686b6a` | Secondary text (subtitle) |
| `--kadu-description` | `#7a7a7a` | Secondary text (Figma "Description Gray") |
| `--kadu-border` | `#e5e7eb` | Borders, dividers |
| `--kadu-radius-pill` | `100px` | Pill input radius (`rounded-pill`) |
| `--kadu-radius-button` | `53px` | Primary CTA radius (`rounded-button`) |
| `--kadu-radius-card` | `16px` | Surface / card radius (`rounded-card`) |

**Never hardcode hex.** Use `bg-kadu-navy`, `text-kadu-gray`, `text-kadu-description`, `rounded-pill`, etc.

Fonts:
- **Geist** (headings) and **Inter** (UI / tabs / buttons) are loaded via `@fontsource-variable` packages, imported once in [src/main.tsx](src/main.tsx). Family names are `"Geist Variable"` and `"Inter Variable"`.
- **Satoshi** (body) has no fontsource package; its woff2 files (Regular 400, Medium 500) must be downloaded from [Fontshare](https://www.fontshare.com/fonts/satoshi) and placed in `public/fonts/`. Until then, body text falls back to `system-ui`.

Tailwind exposes the families as `font-geist`, `font-inter`, `font-satoshi`.

---

## Asset policy

- Every image used in production lives in [public/](public/) (or `src/assets/` if it needs Vite hashing).
- The Figma MCP returns short-lived asset URLs (`https://www.figma.com/api/mcp/asset/...`) that expire in ~7 days. Treat them as reference-only; never commit one in code.
- The canonical brand mark is [public/kadu-icon.svg](public/kadu-icon.svg). It's a multi-path vector and should be preferred over any flattened export.

---

## Documentation

| Doc | What it covers |
|---|---|
| [docs/KADU_PARTNERS_OVERVIEW.md](docs/KADU_PARTNERS_OVERVIEW.md) | Product vision, user roles, business rules |
| [docs/PRODUCT_OVERVIEW.md](docs/PRODUCT_OVERVIEW.md) | Full ecosystem context (jobs, contractors, partners) |
| [docs/DOMAIN_GLOSSARY.md](docs/DOMAIN_GLOSSARY.md) | Canonical terminology |
| [docs/ENGINEERING_STANDARDS.md](docs/ENGINEERING_STANDARDS.md) | Backend code patterns (useful context for the frontend) |
| [docs/API_CONVENTIONS.md](docs/API_CONVENTIONS.md) | Response envelope, idempotency, bandwidth |
| [docs/ROUTE_MATRIX.md](docs/ROUTE_MATRIX.md) | Backend route inventory |
| [docs/DEVELOPER_SETUP.md](docs/DEVELOPER_SETUP.md) | Frontend onboarding (some sections drifted; aligning in a follow-up) |
| [docs/TEST_CREDENTIALS.md](docs/TEST_CREDENTIALS.md) | Test accounts (drifted; reconciled in Phase 1) |
| [docs/backlog/](docs/backlog/README.md) | **Audit findings (Critical → Low) and the Figma-driven build plan** |

---

## Contributing

All changes go through a pull request. Direct pushes to `main` and `staging` are blocked.

**Workflow:**
1. Branch off `dev`: `git checkout -b feat/your-feature dev`
2. Make changes
3. Open a PR targeting `dev` (or `staging` for release candidates)
4. CI must pass (type-check + lint + tests)

**Branch model:**
- `dev` — active development; open PRs here
- `staging` — release candidates, deployed to staging
- `main` — production
