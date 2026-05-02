# Engineering Standards — Kadû Backend (MVP → Scale)

Node/Express + Postgres (UUID) + Prisma. Liberia-friendly reliability: retries, idempotency, bandwidth discipline.

## 0) Goals, non-goals, and decision log

Goals:

- Consistent code patterns across contributors and AI agents
- Correct money flows (ledger + idempotency)
- Strong error handling + offline/retry resilience
- Bandwidth-aware APIs and stable contracts

Non-goals (MVP):

- Microservices (multiple deployable services / separate DBs)
- Hourly billing (timers, rate × hours)
- Push notifications (APNs/FCM)
- Full ads/CMS system
- ML fraud detection (use rules + signals)

Decision log (locked for MVP):

- Primary keys: UUID
- Response envelope: Option B (data/error + meta)
- Money: integer cents (USD)
- Timestamps: ISO 8601 UTC
- Official time source: server (client time is advisory only)
- Uploads: presigned only (API never proxies large files)

---

## 1) Repo structure (single service, modular organization)

Recommended layout:
src/
app.ts
server.ts

    config/
      env.ts
      logger.ts
      constants.ts
      rateLimits.ts
      featureFlags.ts

    db/
      prisma.ts

    common/
      errors/
        AppError.ts
        errorCodes.ts
      http/
        respond.ts
        requestContext.ts
      middleware/
        auth.ts
        requireRole.ts
        validate.ts
        idempotency.ts
        rateLimit.ts
        errorHandler.ts
        requestId.ts
      observability/
        metrics.ts
      security/
        contentFilter.ts
        webhookSignatures.ts
      utils/
        money.ts
        time.ts
        ids.ts
        crypto.ts

    modules/
      jobs/
        jobs.routes.ts
        jobs.controller.ts
        jobs.service.ts
        jobs.repo.ts
        jobs.schemas.ts
        jobs.types.ts
        jobs.dto.ts
        jobs.stateMachine.ts
      offers/
      payments/
      ledger/
      messaging/
      partners/
      admin/

    workers/
      cron.ts
      reconcilePayments.job.ts
      autoApprove.job.ts
      noShow.job.ts
      payoutBatch.job.ts
      sendOutboxNotifications.job.ts

tests/

Rule: Controllers never call Prisma. Repos never contain business logic. Services orchestrate.

---

## 2) Layering rules (non-negotiable)

Controller:

- HTTP concerns only (params, auth context, invoke service, return DTO)
- No Prisma calls
- No complex branching

Service:

- Business rules + orchestration
- Uses transactions for multi-write operations
- Calls provider adapters
- Emits system events/audits

Repo:

- Prisma queries only
- No policy decisions

Policy functions (pure):

- cancellations, no-shows, holds, auto-approvals, markup decisions
- input: plain data
- output: decision object
- must be unit tested

---

## 3) API Contract: Response envelope (Option B) + stability

### Success envelope

{
"data": <payload>,
"meta": {
"requestId": "req\_...",
"serverTime": "2026-02-02T20:10:00Z"
}
}

### Error envelope

{
"error": {
"code": "INVALID*STATE",
"message": "Job is not in a state that allows approval",
"details": { "currentState": "in_progress" },
"retryable": false
},
"meta": {
"requestId": "req*..."
}
}

Rules:

- All responses MUST include meta.requestId
- Errors MUST include retryable boolean
- Do not break clients: changes must be additive-only
- If a breaking change is unavoidable: use /v1 and create /v2, or gate via feature flag

Pagination:

- All list endpoints must use cursor pagination:
  {
  "data": { "items": [...], "nextCursor": "..." },
  "meta": { "requestId": "..." }
  }

---

## 4) Runtime validation + typing (schema-first)

- Every request body validated (Zod recommended)
- Validate path params and query params too
- Types are derived from schemas (z.infer)
- Never trust the client (even your own app)

---

## 5) Error handling (stable, compact, Liberia-friendly)

Use a single AppError:

- code: stable enum
- status: HTTP
- message: safe string
- details: safe object (optional)
- retryable: boolean

HTTP guidance:

- 401 not authenticated
- 403 forbidden
- 404 not found
- 409 conflict (state machine or version conflict)
- 422 validation error
- 429 rate limited
- 503 provider unavailable
- 500 unexpected

No stack traces to clients.
Log stack traces server-side with requestId.

---

## 6) Network resilience & offline-first server patterns (critical)

Assume:

- duplicated requests
- out-of-order requests
- offline clients
- partial completion

Required patterns:

1. Idempotency keys for critical writes:

   - job funding, approvals, withdrawals, refunds
   - partner pickup/return confirmations
   - webhook handlers

2. Client operation IDs:

   - messaging must accept clientMessageId to dedupe

3. Conflict-safe state changes:

   - return 409 with current state in details
   - never "half-apply" multi-step changes

4. Timeouts and async work:
   - request timeouts conservative (10–15s)
   - long operations return operationId and finalize via worker

Bandwidth discipline:

- DTO minimization by default
- include= param to opt-in to heavy fields
- cursor pagination always
- gzip/br at proxy encouraged

Payload limits:

- Max JSON body size: 1–2MB
- Enforce max array lengths (messages, items, etc.)
- Large media always via presigned upload

---

## 7) State machines (single source of truth)

- Define allowed transitions in module.stateMachine.ts
- Service must call assertTransition(from,to)
- Persist authoritative timestamps for transitions
- Server is authoritative for deadlines and windows:
  auto-approval, no-show grace, dispute windows, holds

Client timestamps are advisory only.

---

## 8) Transactions & concurrency (Prisma + Postgres)

Use Prisma transactions for atomic operations:

- job state changes + ledger postings
- funding snapshot + payment record creation
- pickup confirm + payable releases

Concurrency controls:

- Preferred: optimistic locking with version column (integer)
- Return 409 on version mismatch
- For rare high-contention ops, consider row locks inside transaction

Never return 500 for expected conflicts.

---

## 9) Money correctness: ledger + double-entry + idempotency

Rules:

- All money-affecting events produce ledger entries (double-entry)
- Each operation has ledgerGroupId
- Each operation has idempotencyKey (dedupe at ledger layer)

Ledger must net to zero per ledgerGroupId.

Correlation IDs required in logs:

- operationId (business operation)
- ledgerGroupId (money operation)
- providerEventId (webhooks)
- requestId (HTTP)

---

## 10) Pricing engine: config-driven + snapshotting

- pricing_configs is versioned in DB
- promos are admin-configurable
- At every money event, store:
  - pricingConfigVersion
  - pricingBreakdownSnapshotJson
  - promoSnapshotJson (if applied)

Never recompute historic totals from current config.
Unit tests must cover tier boundaries and rounding.

---

## 11) Provider adapters (no lock-in)

Define interfaces:

- PaymentProvider: quote, createCharge, refund, verifyWebhook
- PayoutProvider: payout, getStatus, verifyWebhook
- SmsProvider: sendOtp, sendMagicLink

Services depend on interfaces. Providers live in common/providers/.

Webhook playbook:

- Verify signature always
- Deduplicate by providerEventId
- Persist raw payload (sanitized) + parsed fields
- ACK fast (200) then enqueue heavy work

---

## 12) Logging: Winston standard (OK for prod)

Winston is acceptable. Requirements:

- Structured JSON logs in production
- Every log includes:
  requestId, route, method, status, durationMs,
  identityId (if present), role (if present),
  operationId (if applicable), ledgerGroupId (if applicable)
- Never log secrets: OTP, tokens, full phone/email, payment details
- Mask PII in logs

Recommendation:

- Provide a logger wrapper that auto-injects RequestContext fields.

---

## 13) Observability (minimum viable)

Track:

- request rate and error rate per route
- p95 latency per route
- webhook failure rate
- payout failure rate
- worker failures

Endpoints:

- GET /health (always)
- optional GET /metrics (Prometheus)

---

## 14) Security & abuse controls (MVP-safe)

Rate limits:

- OTP request/verify (per IP + per phone)
- messaging send rate
- offer submissions per hour
- presign generation per minute

Content filtering:

- apply to job descriptions, offer notes, messages
- detect phone numbers/emails/off-platform patterns
- progressive enforcement: warn -> block -> freeze -> support review
- log risk_event for every hit

Phone change security:

- invalidate sessions
- block withdrawals until re-verified
- invalidate payout tokens/sessions
- write audit entry

---

## 15) Feature flags (lightweight)

Use simple feature_flags table:

- key, enabled
- optional countryCode / role filters

Rule:

- risky features ship behind flags
- flags are evaluated in services, not controllers

---

## 16) Database standards (Postgres + Prisma)

IDs:

- UUID primary keys everywhere

Timestamp columns:

- createdAt, updatedAt required
- deletedAt only when you truly need soft delete

Indexing rules (examples; add per module needs):

- jobs(status, countryCode, postedAt)
- offers(jobId, status)
- messages(threadId, createdAt)
- idempotency(identityId, keyHash)
- ledger_entries(ledgerGroupId)

Data integrity:

- Use enums for states (job status, offer status, payment status)
- Where possible, enforce invariants with constraints/checks

JSON usage:

- Allowed for snapshots (pricingBreakdownSnapshotJson, promoSnapshotJson, evidence bundles)
- Avoid JSON for core queryable fields.

---

## 17) Outbox pattern (light version)

If a transaction changes state and must send notification:

- write notifications_outbox row in same transaction
- worker reads outbox and sends
  This prevents "DB committed but notification failed".

---

## 18) Testing requirements (company grade)

Unit tests required for:

- pricing engine (tiers + rounding + promos)
- cancellation/no-show policy decisions
- state machines
- markup model (bands + rounding + cap)
- idempotency store

Integration tests required for:

- auth + ownership checks
- fund/approve/withdraw paths
- webhook verification fixtures

Rule: every bug fix adds a test.
Rule: money modules require higher coverage thresholds.

---

## 19) Performance standards (bandwidth + scale)

- Cursor pagination only
- Limit page size (default 20, max 50)
- Avoid N+1 queries
- Use explicit selects (avoid over-fetching)
- Store derived fields when it saves compute (scores/counters snapshots)

Uploads:

- presigned only
- default caps: images 10MB, video 50MB

---

## 20) Documentation expectations

- Each module has a short README-style header in its service file:
  responsibilities, key invariants, key tables, key routes
- Policies must include examples + unit tests
