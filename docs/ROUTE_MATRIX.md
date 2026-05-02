# Kadû Route Matrix (MVP) — Permissions, Ownership, Side Effects

Legend:

- Roles: C customer, K contractor, P partner, S support, A super_admin
- Ownership checks:
  - POSTER = job.posterIdentityId
  - ASSIGNED = job.assignedContractorIdentityId
  - PARTICIPANT = in thread_participants
- Side effects:
  - L = Ledger write
  - N = Notification enqueue
  - M = System message write
  - CSE = Case creation/update
  - AUD = Audit log / system event
  - RISK = risk event logged / content check
- Idempotency:
  - Recommended for all writes; REQUIRED for money + webhooks.

---

## Authentication (OTP-based)

| Route                            |  Roles | Ownership    | Side effects | Idempotency |
| -------------------------------- | -----: | ------------ | ------------ | ----------- |
| POST /auth/otp/request           | public | n/a          | AUD          | yes         |
| POST /auth/otp/verify            | public | n/a          | AUD          | yes         |
| POST /auth/admin/verify          | public | n/a          | AUD          | yes         |
| POST /auth/admin/password/change |   auth | self (admin) | AUD          | yes         |
| POST /auth/token/refresh         |   auth | self         | AUD          | yes         |
| POST /auth/logout                |   auth | self         | AUD          | yes         |
| GET /auth/me                     |   auth | self         | none         | n/a         |

Notes:

- OTP verify returns 200 with `verified: false` on failure (security best practice)
- For admins, OTP verify returns `adminVerifyToken` instead of session tokens (requires password verification)
- Admin 2FA flow: request OTP → verify OTP → get adminVerifyToken (5 min TTL) → POST /auth/admin/verify with token + password → session tokens
- Admin password requirements: 12+ chars, 1 uppercase, 1 lowercase, 1 number, 1 special character
- Admin passwords expire after 90 days
- Cannot reuse last 5 passwords
- Rate limited: 5 OTP requests per phone per 10 min, 3 per IP per min
- Purpose defaults to LOGIN if omitted
- Dev mode logs OTP to console when Twilio unconfigured

---

## Materials (partner shops)

| Route                                     | Roles | Ownership      | Side effects | Idempotency |
| ----------------------------------------- | ----: | -------------- | ------------ | ----------- |
| POST /materials-orders/:id/pickup/verify  |     P | shop ownership | L, M, N, AUD | REQUIRED    |
| POST /materials-orders/:id/return/confirm |     P | shop ownership | L, M, N, AUD | REQUIRED    |

---

## Wallet & withdrawals

| Route                     | Roles | Ownership | Side effects              | Idempotency |
| ------------------------- | ----: | --------- | ------------------------- | ----------- |
| POST /wallet/withdrawals  |     K | self      | L, N, AUD, RISK(optional) | REQUIRED    |
| POST /partner/withdrawals |     P | self      | L, N, AUD                 | REQUIRED    |

---

(Full route matrix available in `docs/architecture/ROUTE_MATRIX.md` — this excerpt covers Partner-specific routes.)
