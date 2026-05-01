# Developer Setup — Before Writing Code

You've cloned the repo and run `npm run dev`. Great. But before you write your first feature, read these docs **in this order**. They're the mental model you need.

---

## 1. Product Context (15 min read)

**What is kadu-partners?**

It's the shop owner's dashboard. Shop owners and their staff (managers, accountants) use it to:
- View and manage orders (material requests from construction sites)
- Manage their product catalog (items, pricing, photos)
- Track payouts (how much they've earned, when they get paid)
- Review customer feedback
- Manage multiple shop locations

**Who are the users?**
- **Shop Owner** — owns one or more shops, sees all financials, sets pricing
- **Manager** — staff member, can view/edit inventory and orders, but not payout info
- **Accountant** — can view financials and transaction history

See [`/docs/product/PRODUCT_OVERVIEW.md`](/docs/product/PRODUCT_OVERVIEW.md) in the main repo.

---

## 2. Design System & Component Patterns (20 min)

### Tailwind tokens
All colors + spacing are defined in [`src/index.css`](../src/index.css):

```css
--kadu-navy: #01132b           /* Primary: buttons, headers, text */
--kadu-bg: #ececec             /* Page background */
--kadu-white: #fcfbfb          /* Component backgrounds */
--kadu-gray: #686b6a           /* Secondary text */
--kadu-navy-dark: #0d2050      /* Darker accents */
--kadu-text: #01132b
--kadu-text-secondary: #686b6a
```

**Never hardcode colors.** Use `bg-kadu-navy`, `text-kadu-gray`, etc.

### Shared components

All in [`src/components/ui/`](../src/components/ui/):

#### `KaduLogo`
```tsx
import { KaduLogo } from "@/components/ui/kadu-logo";

<KaduLogo size={96} />  // default 96px, rounded-2xl, shows icon + title
```

#### `KaduPillButton`
```tsx
import { KaduPillButton } from "@/components/ui/kadu-pill-button";

<KaduPillButton variant="primary">Login</KaduPillButton>
<KaduPillButton variant="ghost">Cancel</KaduPillButton>
<KaduPillButton isLoading>Processing...</KaduPillButton>
```
- Height 48px, rounded-full
- Primary (dark navy bg), ghost (outline)

#### `KaduPillInput`
```tsx
import { KaduPillInput } from "@/components/ui/kadu-pill-input";

<KaduPillInput 
  placeholder="Enter amount" 
  prefix={<span>$</span>}      // optional left slot
  suffix={<EyeIcon />}         // optional right slot
  hasError={error}
/>
```
- Height 58px, rounded-full, #fcfbfb background
- Supports prefix/suffix for selectors, icons

### Design in Figma

All UI is designed here: [kadu-partners design file (Figma)](https://www.figma.com/design/ilsQc34o5MGGIBtYwY1Gfh/Kad%C3%BB---Servicing-App)

**Before building a feature:**
1. Find the node ID in the Figma URL
2. Screenshot it
3. Match pixel-perfect in your code
4. Use the design tokens (colors, spacing, typography)

---

## 3. Architecture & State Management (20 min)

### Stores (Zustand)

**Auth store** — [`src/stores/auth.store.ts`](../src/stores/auth.store.ts)
```tsx
const { session, setSession, logout } = useAuthStore();

// session = { accessToken: "...", partner: { id, name, phone, ... } }
```

**Location store** — [`src/stores/location.store.ts`](../src/stores/location.store.ts)
```tsx
const { activeLocation, setActiveLocation } = useLocationStore();

// activeLocation = { id, name, address, ... }
// Used for filtering orders, catalog by location
```

### API layer

**Axios client** — [`src/lib/api-client.ts`](../src/lib/api-client.ts)
- Injects Bearer token from auth store
- Unwraps response envelope (all `/api/v1/*` endpoints return `{ data, errors, meta }`)
- Handles 401 refresh (logs out on failure)

**Example:**
```tsx
const { data: orders } = await apiClient.get(
  `/api/v1/orders?locationId=${activeLocation.id}`
);
// Response is automatically unwrapped
```

### Mocking (MSW)

All API calls are intercepted by MSW in dev.

**Auth handler** — [`src/mocks/handlers/auth.ts`](../src/mocks/handlers/auth.ts)
```tsx
// POST /api/v1/auth/partner/login
// Returns { accessToken, partner, locations }
```

**When the backend is ready:**
- Disable MSW (remove `await worker.start()` in `main.tsx`)
- Swap real API endpoints
- Same interface, zero UI changes

### Layout & routing

**Auth layout** — [`src/layouts/auth-layout.tsx`](../src/layouts/auth-layout.tsx)
- Used for login page
- Centered, #ececec background

**Partners layout** — [`src/layouts/partners-layout.tsx`](../src/layouts/partners-layout.tsx)
- Used for all authenticated pages
- Sidebar (collapsible) + topbar + page content
- Sidebar shows nav items with active state
- Topbar shows partner name + logout button

**Routes** — [`src/routes/index.tsx`](../src/routes/index.tsx)
- All routes defined here
- `require-auth` guard redirects unauthenticated users to `/login`

---

## 4. Workflow & Jira Integration

### Picking work

1. Go to [Jira board: kadu.atlassian.net/jira/software/projects/KDU](https://kadu.atlassian.net/jira/software/projects/KDU/boards/1)
2. Filter by "Assigned to me" + Status "To Do"
3. Move ticket to "In Progress"

### Building a feature

1. **Create a branch** off `dev`:
   ```bash
   git checkout dev
   git checkout -b feat/TICKET-123-short-name dev
   ```

2. **Check Figma** for the design (screenshot, dimensions, colors)

3. **Understand the data flow:**
   - What API endpoint does this call? (check `/docs/ROUTE_MATRIX.md` in main repo)
   - What does the response look like? (check `src/types/`)
   - Does it affect Zustand stores? (auth, location)

4. **Build the component/page:**
   - Use shared components (`KaduPillButton`, etc.)
   - Use Tailwind tokens (never hardcode colors)
   - Write unit tests for complex logic

5. **Test it:**
   - `npm run test` (unit tests)
   - `npm run dev` and click through manually
   - Try the test login credentials (see `docs/TEST_CREDENTIALS.md`)

6. **Open a PR** to `dev`:
   ```bash
   git push origin feat/TICKET-123-short-name
   # Then open PR on GitHub
   ```

7. **Link the Jira ticket** in the PR description:
   ```
   Fixes: PARTNERS-123
   
   - Implemented order list page with pagination
   - Added filter by location
   - Wrote unit tests for order store
   ```

8. **Wait for CI + code review:**
   - CI runs: lint, type-check, tests
   - Code owner reviews for patterns, naming, state management

9. **Merge when approved**

---

## 5. Important: Business Logic & Escrow

**Before touching wallet, orders, or payouts, read these:**

- [`/docs/architecture/BACKEND_SPEC.md`](/docs/architecture/BACKEND_SPEC.md) — Money flows
- [`/docs/product/DOMAIN_GLOSSARY.md`](/docs/product/DOMAIN_GLOSSARY.md) — Terminology

Key concepts:
- **Escrow** — funds held in a pool, released when order completes
- **Ledger entry** — immutable record of money movement (affects payouts)
- **Location** — each shop can have multiple locations, orders/inventory per location

If you're building a page that touches money, **ask the maintainer before coding.**

---

## 6. Debugging & Logs

### Browser DevTools
- Check `localStorage` for `auth` and `location` stores
- Check `Network` tab — see MSW responses (they're labeled `[MSW]`)

### Console logs
```tsx
import { useAuthStore } from "@/stores/auth.store";

const { session } = useAuthStore();
console.log("Session:", session);  // See current auth state
```

### TypeScript errors
If you see red squiggles:
```bash
npm run lint              # ESLint
tsc -b                    # Full type check
npm run test              # Run unit tests
```

---

## 7. What NOT to do

❌ Hardcode colors (use Tailwind tokens)
❌ Create new component files for one-off UI (use shared components first)
❌ Call `/api/*` endpoints directly (use `apiClient`)
❌ Change auth store structure without approval (cascades through the app)
❌ Skip tests for complex logic
❌ Force-push to `dev` or `main`

---

## 8. Questions?

- **"How do I...?"** → Ask in Slack or comment on the Jira ticket
- **"What does this component do?"** → Check the JSDoc comments in the file
- **"Is this the right pattern?"** → Check existing code (e.g., `dashboard-page.tsx`) and follow it
- **"Should I create a new store?"** → Probably no. Check existing stores first.

---

## Quick reference

| Command | Purpose |
|---|---|
| `npm run dev` | Start dev server (port 3002) |
| `npm run lint` | ESLint check |
| `tsc -b` | Full TypeScript check |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Watch mode for tests |
| `npm run build` | Production build |

| File | Purpose |
|---|---|
| `src/stores/*.ts` | Zustand state |
| `src/lib/api-client.ts` | HTTP client |
| `src/components/ui/*.tsx` | Shared components |
| `src/features/*/*.tsx` | Feature pages |
| `src/mocks/handlers/*.ts` | MSW handlers |
| `src/types/*.ts` | TypeScript types |

| Concept | Read here |
|---|---|
| Product | `/docs/product/PRODUCT_OVERVIEW.md` |
| Architecture | `/docs/architecture/ARCHITECTURE.md` |
| Money flows | `/docs/architecture/BACKEND_SPEC.md` |
| Routes + RBAC | `/docs/architecture/ROUTE_MATRIX.md` |
| Terminology | `/docs/product/DOMAIN_GLOSSARY.md` |

---

**Ready?** Pick a Jira ticket and start building.
