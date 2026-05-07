# Kadu-Partners — Backlog

This folder has two parts:

- **Audit backlog** (this file + `critical.md` / `high.md` / `medium.md` / `low.md` / `notes.md`) — pre-existing code-quality issues found in a 2026-05-06 review of the cloned repo.
- **[Build backlog](build/README.md)** — the phased build plan derived from the Figma design (52 screens, 9 feature areas, 10 phases). **Start here for feature work.**

The two are cross-linked: each build phase calls out which audit items to tackle while the relevant code is open. Audit items not absorbed by a phase remain standalone tickets here.

---

## Audit backlog

Source: codebase audit performed 2026-05-06 against commit on `main` at clone time.
Scope: full repo (configs, `src/`, `e2e/`, `docs/`).

This backlog captures pre-existing issues found before feature work begins. It is intended to be triaged alongside the Figma-driven feature roadmap, not to block it. Items are tagged so security/auth fixes can ship in parallel with UI build-out.

## How to read this

Each ticket has:
- **ID** — stable identifier (e.g. `C1`, `H3`).
- **Title** — one-line summary.
- **Area** — auth · api · ui · layout · store · docs · tests · build · a11y.
- **Refs** — file paths + line numbers.
- **Problem / Fix / Acceptance** — what, why, and what "done" looks like.

## Index

### Critical — security & data integrity, fix before any production traffic
| ID | Title | Area |
|----|-------|------|
| [C1](critical.md#c1) | Auth hydrate trusts localStorage without server validation | auth |
| [C2](critical.md#c2) | JWTs in localStorage are XSS-exfiltratable | auth · security |
| [C3](critical.md#c3) | Refresh-token race in axios interceptor | api · auth |

### High — correctness, type safety, doc/code drift
| ID | Title | Area |
|----|-------|------|
| [H1](high.md#h1) | Login mutation uses loose error & location types | auth · types |
| [H2](high.md#h2) | API envelope unwrap is unsafe and erases types | api |
| [H3](high.md#h3) | Duplicate, divergent `PageErrorBoundary` implementations | layout |
| [H4](high.md#h4) | `location.store` reads localStorage at module load | store |
| [H5](high.md#h5) | Layout remounts error boundary on every route change | layout |
| [H6](high.md#h6) | README & DEVELOPER_SETUP claim things that don't exist | docs |
| [H7](high.md#h7) | Test credentials drift across docs and mock data | docs · mocks |

### Medium — UX, a11y, missing tests, ergonomics
| ID | Title | Area |
|----|-------|------|
| [M1](medium.md#m1) | `from` redirect has no path validation (open-redirect risk) | auth |
| [M2](medium.md#m2) | Country-code dropdown lacks click-outside / Escape / kbd nav | a11y · ui |
| [M3](medium.md#m3) | Topbar search input is decorative noise | ui · a11y |
| [M4](medium.md#m4) | Notification bell red-dot is misleading | ui · a11y |
| [M5](medium.md#m5) | `location` naming collision in login page | ui |
| [M6](medium.md#m6) | Country-code selector should be extracted before complexity grows | ui |
| [M7](medium.md#m7) | Type-aware ESLint rules not enabled | build |
| [M8](medium.md#m8) | Zero Vitest tests; coverage thresholds disabled | tests |
| [M9](medium.md#m9) | `ReturnsPage` exists but is unrouted | layout |
| [M10](medium.md#m10) | `ConfirmDialog` is not a real dialog | a11y · ui |

### Low — polish, hygiene, defaults
| ID | Title | Area |
|----|-------|------|
| [L1](low.md#l1) | Eye-icon polarity inverted in password reveal | ui |
| [L2](low.md#l2) | `KaduPillInput` hand-lists props, no label association | a11y · ui |
| [L3](low.md#l3) | `KaduPillButton` defaults to `type="submit"` | ui |
| [L4](low.md#l4) | Currency hardcoded to `en-US`/USD | i18n |
| [L5](low.md#l5) | API client timeout hardcoded at 15s | api |
| [L6](low.md#l6) | `forceLogout` uses `window.location.href` | api |
| [L7](low.md#l7) | Unused deps; `shadcn` CLI in `dependencies` | build |
| [L8](low.md#l8) | `tw-animate-css` imported but unused | build |
| [L9](low.md#l9) | E2E mixes `getByRole` and raw `#id` locators | tests |
| [L10](low.md#l10) | No `.env.example` for `VITE_API_BASE_URL` | docs · build |

### Notes & Observations
See [notes.md](notes.md) for non-actionable items, strong points, and context.

## Suggested first-pass order

When time allows around feature work, this is a sensible order:

1. **Pre-feature (do first):** C1, C3, H3, H6, H7. These either block real auth or will mislead anyone joining the project.
2. **Alongside feature build-out:** H1, H2, H4, M9, M10, L2, L3 — touch them as you pass through the relevant files.
3. **Cleanup pass:** L7, L8, L10, M7, M8 — bundle into a single PR once a feature lands.
4. **Defer to backend readiness:** C2 (cookie-based refresh), H5 documentation, L5 (per-request timeout for uploads).

Critical/High items not yet promised to a sprint should still get a `// TODO(backlog: <ID>)` marker in the source so the link survives.
