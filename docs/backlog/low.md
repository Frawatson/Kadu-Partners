# Low

Polish, hygiene, and defaults. Small individually, worth bundling into a single cleanup PR.

---

## L1
**Eye-icon polarity inverted in password reveal**

- **Area:** ui
- **Refs:** [src/features/auth/login-page.tsx:210-214](../../src/features/auth/login-page.tsx#L210-L214)

### Problem
When `showPassword` is `true` (text visible) the open `Eye` icon is shown. Convention everywhere else (GitHub, Bootstrap, Material) is the opposite: open eye = "click to show", strikethrough eye = "click to hide".

### Fix
Swap the icons. Keep `aria-label` text (already correct).

### Acceptance
- Password hidden → open `Eye`. Password visible → `EyeOff`.

---

## L2
**`KaduPillInput` hand-lists props, no label association**

- **Area:** a11y · ui
- **Refs:** [src/components/ui/kadu-pill-input.tsx:9-26](../../src/components/ui/kadu-pill-input.tsx#L9-L26)

### Problem
The component hand-lists a small prop set instead of extending `React.InputHTMLAttributes<HTMLInputElement>`. Consumers can't pass `name`, `onBlur`, `onKeyDown`, `pattern`, `disabled`, etc. There is no `<label htmlFor>` rendered even when consumers pass an `id` — screen readers only hear the placeholder.

### Fix
- Extend `InputHTMLAttributes<HTMLInputElement>`, forward all props, and accept a `ref`.
- Accept a `label` prop and render a visually hidden `<label htmlFor={id}>` when present.
- Switch `onChange` to the native `(e) => void` signature so `name` and `event.target` reach forms naturally.

### Acceptance
- A consumer can pass `name`, `disabled`, `onBlur`, `pattern` directly.
- VoiceOver/NVDA announces the field's label, not its placeholder.

---

## L3
**`KaduPillButton` defaults to `type="submit"`**

- **Area:** ui
- **Refs:** [src/components/ui/kadu-pill-button.tsx:46](../../src/components/ui/kadu-pill-button.tsx#L46)

### Problem
The default `type="submit"` is set before spreading `...props`, so any primary button placed inside a `<form>` triggers submission unless callers remember to override.

### Fix
Default to `type="button"`. Make submit explicit at the call site.

### Acceptance
- Existing login submit button still works (it's already in a `<form>` with the explicit `type` set).
- Adding a primary button to a future form does not accidentally submit.

---

## L4 — RESOLVED (PR-7A)
**Currency hardcoded to `en-US`/USD**

- **Area:** i18n
- **Refs:** [src/lib/money.ts](../../src/lib/money.ts)

### Problem
`Intl.NumberFormat("en-US", { currency: "USD" })` will display USD even though the app targets Liberia (mock data uses `+231`, "Monrovia"). LRD has different conventions and the backend will likely return a currency code.

### Fix
- Read the currency code from the API response.
- Update the helper to take `(cents: number, currency: string, locale?: string)`.

### Acceptance
- Switching mock data currency to `LRD` renders correctly.

### Resolution
PR-7A refactored `formatCents(cents, currency = "USD", locale?)` and added a
`localeForCountry` helper that maps the active store country to an IETF tag
(`LR` → `en-LR`, fallback `en-US`). Zero-decimal currencies (JPY, KRW, etc.)
divide by 1 instead of 100 — handled internally. `WalletSummary`,
`Transaction`, and `WithdrawalRecord` now carry a `currency` field;
fixtures default to `"USD"` until the backend lands. Existing 7+ callers
(orders / catalog / dashboard) keep rendering correctly because the
`currency` parameter is optional. 8 new vitest cases cover USD, LRD, JPY,
zero-amount-with-precision, and locale fallbacks.

---

## L5 — RESOLVED (PR-4B)
**API client timeout hardcoded at 15s**

- **Area:** api
- **Refs:** [src/lib/api-client.ts](../../src/lib/api-client.ts)

### Problem
File uploads (catalog photos, return-evidence photos in `ReturnRequest`) will time out on slow connections. The app explicitly targets Liberia, where connectivity varies.

### Fix
- Allow a per-request timeout override via the axios `config.timeout`.
- Provide an `apiUpload` helper with a longer default (60–120s).

### Acceptance
- Upload requests can run beyond 15s without aborting.

### Resolution
PR-4B added `apiUpload(path, file, opts)` with `UPLOAD_TIMEOUT_MS = 90_000`
(90s). The default 15s on `apiClient` is unchanged for normal JSON requests;
multipart uploads use the helper and inherit the longer timeout. Per-request
timeout overrides via `config.timeout` already worked through axios.

---

## L6
**`forceLogout` uses `window.location.href`**

- **Area:** api
- **Refs:** [src/lib/api-client.ts:97-102](../../src/lib/api-client.ts#L97-L102)

### Problem
A hard reload throws away unsaved form state and TanStack Query caches, and triggers a fresh MSW worker boot. Acceptable as a last resort; cleaner is to dispatch through React Router.

### Fix
- Emit a `force-logout` event (or call a Zustand action) that the router listens for and triggers `navigate("/login", { replace: true })`.
- Reset TanStack Query cache and Zustand state explicitly.

### Acceptance
- Logout from a 401 does not full-page reload.
- Form drafts not yet committed are preserved if appropriate (or explicitly cleared).

---

## L7
**Unused deps; `shadcn` CLI in `dependencies`**

- **Area:** build
- **Refs:** [package.json](../../package.json)

### Problem
`radix-ui`, `recharts`, `@hugeicons/core-free-icons`, `@hugeicons/react`, `class-variance-authority` are installed but never imported. `shadcn` is a CLI tool that lives in `dependencies` instead of `devDependencies`. All bloat install time and the lockfile.

### Fix
- Run `npx depcheck` and remove the unused packages.
- Move `shadcn` to `devDependencies` if kept at all.
- Re-add as soon as a feature actually needs them (Radix `Dialog`/`DropdownMenu` will return when M2/M10 are tackled).

### Acceptance
- `npm install` is faster.
- No unused production deps reported by `depcheck`.

---

## L8
**`tw-animate-css` imported but unused**

- **Area:** build
- **Refs:** [src/index.css:2](../../src/index.css#L2)

### Problem
The package is imported into the global stylesheet but no `animate-*` classes are used anywhere in the markup.

### Fix
Remove the import (and the dep) until it's needed.

### Acceptance
- `grep -r "animate-" src/` returns nothing, and the CSS import is gone.

---

## L9
**E2E mixes `getByRole` and raw `#id` locators**

- **Area:** tests
- **Refs:** [e2e/login.spec.ts](../../e2e/login.spec.ts), [e2e/helpers/auth.ts](../../e2e/helpers/auth.ts)

### Problem
`page.locator("#credential")` couples the test to an exact DOM `id`. A label-based locator (`getByLabel`) would be more durable, but it requires L2 first (no label is currently rendered). The accessibility test runs only on `/login`; nothing covers the protected layout's a11y.

### Fix
- Once L2 lands, switch e2e selectors to `getByLabel` / `getByRole`.
- Add a second axe scan inside the partners layout after authenticated navigation.

### Acceptance
- No `#id`-only locators in the e2e suite.
- The dashboard route also runs an axe-core scan.

---

## L10
**No `.env.example` for `VITE_API_BASE_URL`**

- **Area:** docs · build
- **Refs:** [src/lib/api-client.ts](../../src/lib/api-client.ts), [README.md](../../README.md)

### Problem
`VITE_API_BASE_URL` is consumed at runtime but isn't documented in any `.env.example`. New devs won't know it exists.

### Fix
- Add `.env.example` at the repo root listing every `VITE_*` var with a comment per line.
- Reference it from the README.

### Acceptance
- A new contributor can `cp .env.example .env.local` and have a working dev environment.
