# Kadû Partners — Product & Vision Overview

## TL;DR

**Kadû Partners** is the desktop-first web portal for shop owners and managers in Liberia to manage their storefront in the Kadû marketplace. It's the supply side of the materials ecosystem — shops list products, receive orders from contractors, manage inventory, handle pickup verification, and collect payouts, all through a single dashboard.

---

## 1) What Is Kadû Partners?

Kadû Partners is a web portal designed for **shop owners and managers** to:

- List and manage their product catalog (pricing, photos, stock)
- Receive and fulfill orders from contractors working on Kadû jobs
- Manage multiple store locations
- Track wallet balance, transaction history, and request payouts
- Verify order pickups (QR code + 6-digit code)
- Handle returns and customer inquiries

It is one of four surfaces in the Kadû ecosystem:

| App                   | Platform            | Users                 |
| --------------------- | ------------------- | --------------------- |
| Kadû (Customer)       | iOS/Android         | Customers posting jobs |
| Kadû Pro (Contractor) | iOS/Android         | Service providers     |
| **Kadû Partners**     | Web (desktop-first) | **Shop owners/staff** |
| Kadû Admin            | Web (desktop-first) | Kadû operations team  |

All four apps talk to a single backend.

---

## 2) The Problem It Solves

### Problem 1: Contractor Cash Leakage

**Before Kadû:** Customers hand contractors cash to buy materials. Contractors often:
- Walk off with the money
- Buy cheaper/wrong parts and pocket the difference
- Delay material purchases, delaying jobs

**Kadû Partners solves:** Customers fund orders directly to the shop through Kadû. Contractors pick up materials they know are paid for. No cash in hand = no risk.

### Problem 2: Price Discovery & Inventory Friction

**Before Kadû:** Customers or contractors had to:
- Visit multiple shops across town to compare prices
- Call ahead and hope items are in stock
- Make trips for nothing if stock was unavailable

**Kadû Partners solves:** Shops list their full catalog with pricing and live stock levels. Customers can browse prices and check availability instantly before ordering.

### Problem 3: Shop Visibility & Revenue

**Before Kadû:** Shops relied on foot traffic and word-of-mouth.
- Limited geographic reach
- No way to market beyond their immediate area
- High customer acquisition cost

**Kadû Partners solves:** Shops get automatic visibility in the Kadû marketplace whenever contractors need materials. They reach a new customer segment (Kadû users) with **zero marketing spend**.

---

## 3) Who It's For

### Target Businesses

- **Hardware stores**
- **Plumbing suppliers**
- **Building materials shops**
- **Automotive parts stores**
- **General material / tool retailers**

**Geographic focus:** Liberia (Phase 1), expanding to West Africa (Phase 2+).

### User Roles

| Role | Access |
|---|---|
| **Shop Owner** | Full access: orders, catalog, wallet, withdrawals, shop settings, payout methods |
| **Manager** | Orders + catalog only; no wallet or withdrawal access |

**Invitation model:** Partners are **invite-only**. Kadû admin creates accounts and sends invite links. No self-registration.

---

## 4) Where It Fits in the Kadû Ecosystem

### Materials Order Flow

1. **Customer** (on Kadû mobile app) adds a job and opts to source materials from Kadû Partners.
2. **Contractor** (on Kadû Pro) sees available materials, creates an order, and selects items.
3. **Customer** funds the materials order through Kadû. Funds are escrowed.
4. **Partner Shop** (on Kadû Partners portal) receives the order, confirms, and prepares items.
5. **Contractor** picks up items and verifies via QR code + 6-digit PIN (immutable).
6. **Partner** payout is released post-pickup; money flows to their wallet.

This ensures trust at every step:
- Customers know funds are protected
- Contractors know items are reserved and paid-for
- Shops know they'll be paid when pickup is verified

---

## 5) Core Product Features

### 5.1 Dashboard
Stores landing page showing:
- Quick stats: today's orders, available balance, pending balance, total earned
- 7-day revenue chart
- Stock alerts (low-inventory items)
- Setup progress banner (profile, photos, catalog, payout method)
- Quick action button: **"Verify Pickup"** to jump directly to the verification flow

### 5.2 Orders
Order management center:
- **Tab views:** Active, Completed, Returns, Cancelled
- **Order detail page:** full order info, line items, contractor details, job reference
- **Status transitions:** Shops manually confirm and mark as "ready for pickup"
- **Pickup verification flow:**
  - QR code scan OR 6-digit code entry
  - 30-minute code validity window
  - Immutable confirmation (cannot be undone)
  - Strong confirmation dialog showing full order details before final submit
- **Return flow:** Handle return requests from customers, confirm or reject

### 5.3 Catalog
Inventory & product management:
- **List/grid view toggle** of all items
- **Add/edit item form** (name, description, SKU, price, photos, stock quantity, category)
- **Category management** (view, edit, organize)
- **Stock editing** (quick update quantities)
- **Item status** (Active / Disabled)

### 5.4 Wallet
Financial management:
- **Balance overview** (available, pending, total earned)
- **Transaction history** with filters (date range, transaction type)
- **Withdrawal flow** (select amount, choose payout method, confirm)
- **Payout methods** (Mobile Money (MoMo) and Bank account)
- **Payout method management** (add, edit, delete)

### 5.5 Shop Profile
Storefront customization:
- **Business info** (name, phone, business type)
- **Address & location**
- **Operating hours** (per day)
- **Storefront photos** (gallery)
- **Shop visibility toggle** (enable/disable accepting orders)
  - **Constraint:** Cannot toggle off if pending orders exist
  - Shows blocking order count with links to those orders

### 5.6 Multi-Location Support
For franchises or chains:
- **Location switcher** always visible in the top bar (even single-location shops see it)
- **Scoped data:**
  - Dashboard, Orders, Catalog are location-specific
  - Wallet, Withdrawals, Settings are account-level (not per-location)
- **Smooth switching:** Data refreshes when location changes

### 5.7 Settings
Account & notification management:
- **Profile edit** (name, email, phone, photo)
- **Notification preferences** (order alerts, payout notifications, etc.)

### 5.8 Reviews
Customer feedback & reputation:
- View ratings and reviews from customers who picked up materials
- Build shop reputation over time

---

## 6) Onboarding Flow (Partner Signup → Approval → Dashboard)

1. **Invite:** Kadû admin sends partner an invite link via email/SMS
2. **Accept & create password:** Partner clicks link, sets password
3. **7-step wizard:**
   - Business name, type, phone
   - Address & location
   - Operating hours (per day)
   - Storefront photos (3+ recommended)
   - Add first catalog item (prove they can list products)
   - Add payout method (MoMo or Bank)
   - Review & submit
4. **Pending review:** Partner waits for Kadû admin approval
5. **Approved:** Admin approves in backend; partner gets email notification
6. **Dashboard:** Partner lands on dashboard with setup progress banner
7. **Setup completion:** As partner checks off setup items, they unlock access to full features (if phased)

**Key rule:** Dashboard data is only visible after admin approval; wizard completion does not grant access.

---

## 7) Order State Machine

```
NEW
  ↓
FUNDED (customer has paid)
  ↓
CONFIRMED (shop acknowledged order)
  ↓
PREPARING (shop working on order)
  ↓
READY_FOR_PICKUP (items ready)
  ↓
PICKED_UP (contractor verified pickup)
  ↓
[END — payout released]

RETURN_REQUESTED (customer requests return)
  ↓
  ├─→ RETURN_CONFIRMED (shop accepts return)
  └─→ RETURN_REJECTED (shop denies return)

CANCELLED (at any stage if both agree)
```

**Shops control:** CONFIRMED → PREPARING → READY_FOR_PICKUP

**Verification step (immutable):** Contractor scans QR or enters 6-digit code → status moves to PICKED_UP. **Cannot be undone.**

---

## 8) Key Business Rules (Developer Must-Knows)

1. **Partners never see Kadû's markup**
   - Show only: base price + partner's net payout
   - Hide: Kadû margin, customer-facing price, "markup" terminology (never use this word in the portal)

2. **Pickup confirmation is immutable**
   - Once a contractor verifies pickup via QR/code, it cannot be undone
   - Require a strong confirmation dialog with full order details before final submit
   - If there's a dispute post-pickup, escalate to support (not an app undo)

3. **Shop visibility toggle is gated by pending orders**
   - If shop tries to toggle off with pending orders: show error
   - Display count of blocking orders with links
   - Only allow toggle once all pending orders are complete/cancelled

4. **All money is integer cents**
   - `$3.50` = `350` cents (never floats)
   - Use `formatCents()` utility everywhere
   - Backend API always sends/receives cents

5. **Returns are exceptions, not routine**
   - Materials are non-refundable by default
   - Suggested copy: "Returns are accepted at the shop's discretion."
   - Returns require explicit shop confirmation

6. **Multi-location is always visible**
   - Even single-location shops see the location switcher in the top bar
   - Maintains consistent UX across all partner types

7. **Manager role cannot access Wallet or Withdrawals**
   - Route these features with role checks (server + UI)
   - Managers see Orders + Catalog only
   - Only Owners can view financial data and request payouts

---

## 9) Launch Phases

| Phase | Timeline | Goals | Partner Status |
|---|---|---|---|
| **Phase 1 — Pre-Launch** | Current | Data collection, waitlist, admin setup | Partners portal UI built, mocked, invite-only onboarding ready |
| **Phase 2 — Marketplace Launch** | Q3 2026 (estimated) | Live orders, payments, contractor dispatch | Full backend integration, real orders flowing through portal, payouts live |

**Gate:** Phase 2 only begins after Phase 1 data confirms sufficient supply/demand per category in Liberia.

---

## 10) Current Build Status

| Feature | Status | Notes |
|---|---|---|
| **Login** | ✅ Implemented | Email/phone + password; redirects on 401; token persisted |
| **Onboarding Wizard** | ⬜ Placeholder | 7-step flow, form fields ready, no backend integration |
| **Dashboard** | ⬜ Placeholder | Layout + mocked stats/charts, no live data |
| **Orders** | ⬜ Placeholder | List, detail, pickup QR flow, no backend |
| **Catalog** | ⬜ Placeholder | List/grid, add/edit forms, no backend persistence |
| **Wallet** | ⬜ Placeholder | Balance, transaction history, withdrawal flow, all mocked |
| **Shop Profile** | ⬜ Placeholder | Forms + upload preview, no backend |
| **Multi-location** | ⬜ Placeholder | Location switcher UI, infrastructure in place |
| **Settings** | ⬜ Placeholder | Edit profile, notifications mocked |
| **Reviews** | ⬜ Placeholder | Display layout mocked |
| **Backend API routes** | ❌ Not started | Endpoints not yet implemented |
| **MSW mock handlers** | ⬜ Minimal | Only auth.ts exists; feature handlers TBD |

**How it works now:** All API calls are mocked via MSW v2. When the backend is ready, MSW is removed — feature code doesn't change.

---

## 11) Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| **Framework** | Vite 7 + React 19 | TypeScript strict mode |
| **Language** | TypeScript | Strict mode, no `any` |
| **Styling** | Tailwind CSS v4 | Design tokens: `--kadu-navy`, `--kadu-bg`, `--kadu-white`, `--kadu-gray` |
| **Routing** | React Router v7 | File-based or explicit routes |
| **Server state** | TanStack React Query v5 | 30s staleTime, 2 retries by default |
| **Client state** | Zustand v5 | Auth + location stores |
| **API mocking** | MSW v2 | Mock Service Worker; no backend hit in dev |
| **Components** | shadcn/ui + Radix | Custom Kadu components on top |
| **Icons** | HugeIcons + Lucide | Mix as needed |
| **Testing** | Vitest + Testing Library | Unit + integration tests |
| **Build** | Vite | Configured for 3002 dev port |

**Key files to know:**
- `vite.config.ts` — path aliases, dev proxy setup
- `src/main.tsx` — MSW initialization
- `src/stores/` — auth + location Zustand stores
- `src/lib/` — query client, API client, money utilities
- `src/mocks/` — MSW handlers and data factories

---

## 12) Where to Go Next

### Required Reading

1. [KADU_PARTNERS_DEV_HANDOFF.md](../KADU_PARTNERS_DEV_HANDOFF.md) — Full spec, folder structure, tech setup
2. [DEVELOPER_SETUP.md](./DEVELOPER_SETUP.md) — Design tokens, shared components, Figma links
3. [TEST_CREDENTIALS.md](./TEST_CREDENTIALS.md) — Mock accounts for testing

### Reference Docs

- [DOMAIN_GLOSSARY.md](./DOMAIN_GLOSSARY.md) — Kadû terminology (Order, Partner, Job-linked Cart, etc.)
- [PRODUCT_OVERVIEW.md](./PRODUCT_OVERVIEW.md) — Full Kadû ecosystem context, roles, marketplace loop
- [API_CONVENTIONS.md](./API_CONVENTIONS.md) — Response envelope, idempotency, error handling standards
- [ROUTE_MATRIX.md](./ROUTE_MATRIX.md) — All backend routes, permissions, side effects per route
- [ENGINEERING_STANDARDS.md](./ENGINEERING_STANDARDS.md) — Code patterns, layering, testing, security

### Figma

- Ask your tech lead or product manager for the Figma link (design tokens, component specs, full UI)

---

## 13) Quick Dev Checklist

- [ ] Read KADU_PARTNERS_DEV_HANDOFF.md
- [ ] Run `npm install` in kadu-partners/
- [ ] Run `npm run dev` (launches on localhost:3002)
- [ ] Check login page loads
- [ ] Review MSW handlers in `src/mocks/`
- [ ] Try mocking a new API call for a feature
- [ ] Read ENGINEERING_STANDARDS.md for code patterns

---

## Questions?

Refer to the handoff docs linked above, or ask your team lead.

This is a **UI-first, Phase 1 build**. All pages are designed and mocked. Ready for backend integration once endpoints are available.
