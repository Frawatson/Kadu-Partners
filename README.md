# kadu-partners

Kadû Partners Web Portal — React + Vite frontend for shop owners and managers.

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
