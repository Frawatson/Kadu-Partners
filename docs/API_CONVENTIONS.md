# API Conventions (Kadû Backend)

This is a **single reference** for HTTP patterns and "Liberia-friendly" behavior.

---

## 1) Response envelope (Option B)

All routes must return one of:

### Success
```json
{
  "data": { },
  "meta": {
    "requestId": "req_...",
    "serverTime": "2026-02-02T20:10:00Z"
  }
}
```

### Error
```json
{
  "error": {
    "code": "INVALID_STATE",
    "message": "Job is not in a state that allows approval",
    "details": { "currentState": "in_progress" },
    "retryable": false
  },
  "meta": { "requestId": "req_..." }
}
```

Rules:
- `code` is stable and documented.
- `retryable=true` only when a safe retry is expected.

---

## 2) Idempotency (critical for Liberia networks)

- Recommended for **all writes**.
- REQUIRED for:
  - money routes
  - provider webhooks
  - any route that can be double-tapped (fund, cancel, approve, withdraw).

Client sends:
- `Idempotency-Key: <uuid>` header (or equivalent).
Server stores a hash `(identityId, route, keyHash)` and returns the original response if replayed.

---

## 3) Bandwidth discipline

- Prefer small payloads.
- Use `include=` to opt-in to heavy sections (messages, evidence, large lists).
- Avoid returning raw media URLs by default; use presigned access when needed.
- Support pagination for lists:
  - `?cursor=` + `?limit=` (default 20, max 50)

---

## 4) Time rules

- All timestamps are **ISO 8601 UTC**.
- Server time is the "official" time source.
- Client time is advisory only (for UI), never authoritative.

---

## 5) Privacy rules (non-negotiable)

- Contractors cannot see exact lat/lng or `meetingPointText` until assigned.
- Avoid sending last names to other users.
- Redact PII in logs (mask phones/emails).

---

## 6) Errors and retries

- Use structured error codes.
- Mark retryable errors explicitly:
  - `retryable=true` for transient provider timeouts, network blips, and safe idempotent retries.
  - `retryable=false` for validation, auth, or invalid-state transitions.

---

## 7) Webhooks (Stripe / MoMo PSP)

- Verify signature always.
- Deduplicate by providerEventId.
- ACK fast; queue heavy processing to workers.
- Store sanitized raw payload + parsed fields for support.

---
