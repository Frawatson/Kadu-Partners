# Critical

These items affect security or core correctness of authenticated flows. Do not deploy a real backend behind this app until at least C1 and C3 are addressed.

---

## C1
**Auth hydrate trusts localStorage without server validation**

- **Area:** auth
- **Refs:** [src/stores/auth.store.ts:77-93](../../src/stores/auth.store.ts#L77-L93), [src/mocks/handlers/auth.ts:39-45](../../src/mocks/handlers/auth.ts#L39-L45)

### Problem
On startup `hydrate()` marks the user `isAuthenticated: true` as soon as a token *string* exists in `localStorage`. There is no `/auth/partner/me` round-trip, so a stale, forged, or expired token gives an unbounded "logged-in" UX. The mock handler for `/auth/partner/me` already exists and is never called. Today this is masked because every feature page is a placeholder that fires no API requests — once a real query mounts on the dashboard, the user will see authenticated chrome briefly before being kicked to login.

### Fix
- Add a session-validation step to `hydrate()`: call `apiClient.get("/auth/partner/me")` and only set `isAuthenticated` on success.
- Expose an `isHydrating` flag and render a spinner from `App` until the call resolves so there is no auth flash.
- On 401, run `forceLogout()` rather than rendering authenticated UI.

### Acceptance
- Pasting a known-bad token into localStorage and reloading lands on `/login`, not the dashboard.
- A valid token loads the dashboard with no flicker, no "logged-in then logged-out" bounce.
- A new Vitest spec for `hydrate()` covers the happy path and the 401 path.

---

## C2
**JWTs in localStorage are XSS-exfiltratable**

- **Area:** auth · security
- **Refs:** [src/stores/auth.store.ts:38-40](../../src/stores/auth.store.ts#L38-L40), [src/lib/api-client.ts:34](../../src/lib/api-client.ts#L34)

### Problem
Both the access token *and* the refresh token are persisted in `localStorage`. Any successful XSS — third-party script, dependency compromise, future `dangerouslySetInnerHTML` — can read both and impersonate the partner indefinitely. The README justifies persistence with "shared-device support", but persistence and storage location are independent decisions.

### Fix
- Move the refresh token to a cookie set by the backend: `HttpOnly; Secure; SameSite=Lax; Path=/auth`.
- Hold the access token only in memory (Zustand state, not the persisted slice). Re-acquire it on tab open via `/auth/partner/refresh`.
- Add a strict `Content-Security-Policy` (no inline scripts, allowlisted domains).
- Until the backend supports this, document the deviation in `SECURITY.md` and add `// TODO(backlog: C2)` at the storage call sites.

### Acceptance
- DevTools → Application → Local Storage shows no `accessToken` or `refreshToken` keys after login.
- Page reload still keeps the user logged in via cookie-based refresh.
- A documented deviation exists if the backend can't ship cookie auth in time.

---

## C3
**Refresh-token race condition in the axios interceptor**

- **Area:** api · auth
- **Refs:** [src/lib/api-client.ts:58-82](../../src/lib/api-client.ts#L58-L82)

### Problem
When N concurrent requests all 401, each independently flips its own `_retry`, posts to `/auth/partner/refresh`, and overwrites the new tokens N times. With the current MSW mock returning fixed strings the result looks fine. Against a real backend with refresh-token rotation, only the last response is valid; every earlier rotation invalidates a token that another retry is about to use, force-logging the user out at random.

### Fix
- Dedupe refreshes with a singleton in-flight `Promise<string>` stored at module scope:
  - First 401 starts the refresh; subsequent 401s `await` the same promise.
  - Resolve with the new access token; reject on failure (then `forceLogout`).
  - Clear the singleton in both terminal branches.
- Re-attach `Authorization: Bearer <newToken>` to the queued original requests before retrying them.

### Acceptance
- A test that fires 5 concurrent requests that all 401 results in exactly **one** call to `/auth/partner/refresh` and 5 retried originals.
- After the refresh, all 5 retries use the same new access token.
- A refresh failure logs everyone out cleanly without unhandled rejections.
