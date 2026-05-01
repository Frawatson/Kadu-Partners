# kadu-partners

Kadû Partners Web Portal — the React + Vite frontend for shop owners and managers.  
This is a **UI-first repo**: all pages are built and fully navigable. Backend API endpoints are not yet implemented — everything is mocked via MSW in dev.

---

## Stack

| Tool | Version | Notes |
|---|---|---|
| React | 19 | |
| Vite | 7 | Port **3002** |
| TypeScript | 5 (strict) | |
| Tailwind CSS | v4 | `@tailwindcss/vite` plugin |
| React Router | v7 | BrowserRouter + nested layouts |
| TanStack Query | v5 | staleTime 30s, retry 2 |
| Zustand | v5 | Auth + Location stores |
| MSW | v2 | All `/api/v1/*` mocked in dev |
| Axios | latest | Bearer injection + envelope unwrap |
| Vitest + RTL | latest | Unit tests |

---

## Getting started

```bash
# 1. Install dependencies
cd kadu-partners
npm install

# 2. Copy MSW service worker into public/ (one-time)
npx msw init public/ --save

# 3. Start dev server
npm run dev
# → http://localhost:3002
```

**No backend needed.** All API calls in dev are intercepted by MSW with mock data.

### Test login

Go to `http://localhost:3002` — you'll land on the login page.

| Field | Value |
|---|---|
| Phone | `+231 555-000-5555` (Miatta Konneh) or `+231 555-000-6666` (Emmanuel Dolo) |
| Password | Any 8+ characters, e.g. `TestPass123` |

See [docs/TEST_CREDENTIALS.md](docs/TEST_CREDENTIALS.md) for full details.

---

## Before Writing Code

**If you're building features:** read [docs/DEVELOPER_SETUP.md](docs/DEVELOPER_SETUP.md)

It covers:
- Product context (what is kadu-partners? who are the users?)
- Design system (Tailwind tokens, shared components, Figma)
- Architecture (state management, API layer, mocking)
- Jira workflow (picking tickets, opening PRs, linking issues)
- Important business logic (escrow, ledger entries)

This doc is required reading — skip it at your own peril.

---

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Dev server on port 3002 |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | ESLint |
| `npm run test` | Vitest unit tests (single run) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Coverage report |

---

## Project structure

```
src/
├── App.tsx                    # Root: hydrate auth, mount router
├── main.tsx                   # Bootstrap MSW → createRoot
├── index.css                  # Design tokens + Tailwind base
│
├── types/
│   ├── api.ts                 # Response envelope types
│   ├── partner.ts             # Partner / shop identity
│   ├── catalog.ts             # Catalog items + categories
│   ├── order.ts               # Materials orders
│   └── wallet.ts              # Wallet, transactions, payout methods
│
├── stores/
│   ├── auth.store.ts          # Zustand: partner session
│   └── location.store.ts      # Zustand: active shop location
│
├── lib/
│   ├── api-client.ts          # Axios + Bearer injection + 401 refresh
│   ├── query-client.ts        # Shared TanStack QueryClient
│   ├── money.ts               # formatCents / parseToCents
│   └── utils.ts               # cn, formatDate, timeAgo
│
├── mocks/
│   ├── browser.ts             # MSW worker setup
│   ├── data/index.ts          # Mock partner, orders, catalog, wallet
│   └── handlers/
│       ├── auth.ts            # POST /auth/partner/login (active)
│       └── index.ts           # Export handlers list
│
├── layouts/
│   ├── auth-layout.tsx        # Centered login shell (#ECECEC bg)
│   └── partners-layout.tsx    # Sidebar + topbar app shell
│
├── routes/
│   ├── index.tsx              # All route definitions
│   └── require-auth.tsx       # Auth guard (redirects to /login)
│
├── components/
│   ├── placeholder-page.tsx   # Shared "Coming soon" stub for unbuilt pages
│   ├── ui.tsx                 # StatusBadge, PageHeader, Spinner, etc.
│   └── ui/
│       ├── kadu-logo.tsx      # Brand icon + title component
│       ├── kadu-pill-button.tsx  # Full-width dark pill button
│       └── kadu-pill-input.tsx   # Pill input (supports prefix/suffix)
│
└── features/
    ├── auth/
    │   └── login-page.tsx     # Email/phone + password login
    ├── dashboard/
    │   └── dashboard-page.tsx # Placeholder
    ├── orders/
    │   └── orders-page.tsx    # Placeholder
    ├── catalog/
    │   └── catalog-page.tsx   # Placeholder
    ├── wallet/
    │   └── wallet-page.tsx    # Placeholder
    ├── shop-profile/
    │   └── shop-profile-page.tsx  # Placeholder
    ├── locations/
    │   └── locations-page.tsx # Placeholder
    ├── reviews/
    │   └── reviews-page.tsx   # Placeholder
    └── settings/
        └── settings-page.tsx  # Placeholder
```

---

## Auth model

Partners use **email/phone + password** (not OTP). This design supports shared tablet use by multiple shop staff.

- **Dev / staging**: Auth is mocked in the frontend. Any 8+ character password is accepted.
- **Production**: Backend endpoints are not yet implemented — see `BACKEND_SPEC.md` for the roadmap.

The auth guard (`require-auth.tsx`) redirects unauthenticated users to `/login`. On login success, the session (access token + partner profile) is stored in Zustand and persisted to `localStorage`.

---

## Routes

| Path | Page | Status |
|---|---|---|
| `/login` | Login | ✅ Working |
| `/dashboard` | Dashboard | 🔲 Placeholder |
| `/orders` | Orders | 🔲 Placeholder |
| `/catalog` | Catalog | 🔲 Placeholder |
| `/wallet` | Wallet | 🔲 Placeholder |
| `/shop-profile` | Shop Profile | 🔲 Placeholder |
| `/locations` | Locations | 🔲 Placeholder |
| `/reviews` | Reviews | 🔲 Placeholder |
| `/settings` | Settings | 🔲 Placeholder |

---

## Contributing

All changes go through a pull request. Direct pushes to `main` and `staging` are blocked for contributors.

**Workflow:**
1. Branch off `dev`: `git checkout -b feat/your-feature dev`
2. Make your changes
3. Open a PR targeting `dev` (or `staging` for release candidates)
4. CI must pass (type-check + lint + tests)
5. Awaiting approval from `@ssaryonjr`

**Branch model:**
- `dev` — active development, open PRs here
- `staging` — release candidates, deployed to staging environment
- `main` — production

See [docs/TEST_CREDENTIALS.md](docs/TEST_CREDENTIALS.md) for test accounts.


## Stack

| Tool | Version | Notes |
|---|---|---|
| React | 19 | |
| Vite | 7 | Port **3002** |
| TypeScript | 5 (strict) | |
| Tailwind CSS | v4 | `@tailwindcss/vite` plugin |
| React Router | v7 | BrowserRouter + nested layouts |
| TanStack Query | v5 | staleTime 30s, retry 2 |
| Zustand | v5 | Auth + Location stores |
| MSW | v2 | All `/api/v1/*` mocked in dev |
| Axios | latest | Bearer injection + envelope unwrap |
| Recharts | 2.x | Revenue chart |
| Vitest + RTL | 4.x | Unit tests |

## Getting started

```bash
# From the repo root
cd kadu-partners

# Install deps
npm install

# Copy MSW service worker to public/
npx msw init public/ --save

# Start dev server (port 3002)
npm run dev
```

> **Backend not required.** All API calls are intercepted by MSW in development with realistic mock data. The real API proxy (localhost:3000) is only used in production builds.

## Available commands

| Command | Description |
|---|---|
| `npm run dev` | Start dev server on port 3002 |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | ESLint |
| `npm run test` | Vitest unit tests |
| `npm run test:ui` | Vitest with browser UI |
| `npm run coverage` | Test coverage report |

## Project structure

```
src/
├── app.tsx                  # Root: hydrate auth, mount router
├── main.tsx                 # Bootstrap MSW → createRoot
├── index.css                # Design tokens + Tailwind base
│
├── types/
│   ├── api.ts               # Response envelope types
│   ├── partner.ts           # Partner / shop identity
│   ├── catalog.ts           # Catalog items + categories
│   ├── order.ts             # Materials orders (10 statuses)
│   └── wallet.ts            # Wallet, transactions, payout methods
│
├── stores/
│   ├── auth.store.ts        # Zustand: partner session
│   └── location.store.ts    # Zustand: active shop location
│
├── lib/
│   ├── api-client.ts        # Axios + Bearer injection + 401 refresh
│   ├── query-client.ts      # Shared TanStack QueryClient
│   ├── money.ts             # formatCents / parseToCents / centsToInputValue
│   └── utils.ts             # cn, formatDate, timeAgo, etc.
│
├── mocks/
│   ├── browser.ts           # MSW worker setup
│   ├── data/index.ts        # All mock data (orders, catalog, wallet, etc.)
│   └── handlers/
│       ├── auth.ts
│       ├── dashboard.ts
│       ├── catalog.ts
│       ├── orders.ts
│       ├── wallet.ts
│       └── index.ts
│
├── layouts/
│   ├── auth-layout.tsx      # Centered auth shell
│   └── partners-layout.tsx  # Sidebar + topbar app shell
│
├── routes/
│   ├── index.tsx            # All route definitions
│   └── require-auth.tsx     # Auth guard
│
├── features/
│   ├── auth/
│   │   ├── login-page.tsx
│   │   ├── forgot-password-page.tsx
│   │   ├── invite-accept-page.tsx
│   │   └── onboarding-wizard.tsx  # 7-step setup wizard
│   ├── dashboard/
│   │   └── dashboard-page.tsx
│   ├── catalog/
│   │   └── catalog-page.tsx
│   ├── orders/
│   │   ├── orders-page.tsx
│   │   └── order-detail-page.tsx
│   ├── returns/
│   │   └── returns-page.tsx
│   ├── wallet/
│   │   └── wallet-page.tsx
│   └── settings/
│       └── settings-page.tsx
│
├── components/
│   ├── ui.tsx               # StatusBadge, PageHeader, Spinner, EmptyState, ConfirmDialog, StatCard
│   └── page-error-boundary.tsx
│
└── test/
    └── setup.ts             # Vitest + @testing-library/jest-dom
```

## Key rules enforced everywhere

### Money
- **All monetary values are integer cents.** `$3.50 = 350`. Never `3.5` or `"3.50"`.
- Always use `formatCents(amount)` for display.
- Never display Kadû markup to partners — show `baseTotal` and `netPayout` only.

### Business rules
1. **Verify Pickup** is always reachable in ≤2 clicks from dashboard (amber CTA in top bar + dashboard hero banner)
2. **Shop disable is blocked** when pending orders exist (enforced in Settings → Shop Status)
3. **Pickup confirmation is immutable** — strong confirm dialog with warning text required before calling `pickup-verify`
4. **Materials returns are non-refundable by default** — exceptions shown in Returns page with policy notice
5. **All orders/catalog/stats are location-scoped** via `activeLocationId`; wallet is account-level
6. **Partners never see Kadû markup** — line items show `baseUnitPrice` and `baseSubtotal` only

### Auth
- Partners use email/phone + **password** (not OTP — enables shared tablet use)
- localStorage keys: `kadu_partners_access_token`, `kadu_partners_refresh_token`, `kadu_partners_identity`
- 401 → attempt `/auth/partner/refresh` → on failure clear storage + redirect to `/login`

## Design tokens

| Token | Value |
|---|---|
| `--kadu-navy` | `#132e69` |
| `--kadu-amber` | `#f59e0b` |
| `--kadu-bg` | `#f8f9fb` |
| `--kadu-surface` | `#ffffff` |
| `--kadu-border` | `#e5e7eb` |

Fonts: **Geist** (headings) + **Satoshi** (body) — loaded via `@font-face` from `/public/fonts/`. Download from Vercel (Geist) and Fontshare (Satoshi) and place in `public/fonts/`.

## MSW mock accounts

| Email | Password | Role |
|---|---|---|
| `owner@broadstreet.lr` | `password123` | Owner |

Locations: Broad Street Hardware (default), Sinkor Branch

## Connecting to the real backend

Replace the MSW handlers with real API calls by:
1. Remove the `if (import.meta.env.DEV) { worker.start() }` block in `main.tsx`
2. Delete `src/mocks/` (or keep for testing)
3. The `apiClient` already proxies to `localhost:3000` in dev and uses the backend URL in production

All types in `src/types/` mirror the backend's response envelopes exactly. No changes needed in feature code.
