# Test Credentials — Kadu Partners

These accounts are for local development and staging only.

## Partner test accounts

All accounts accept **any** 6-digit OTP in dev/staging — no real SMS is sent.

| Account | Phone | Business | Status |
|---|---|---|---|
| Miatta Konneh | `+1 555-000-5555` | Konneh Hardware & Supplies | APPROVED |
| Emmanuel Dolo | `+1 555-000-6666` | Dolo Electronics | APPROVED |

## How to log in (local)

1. Start the backend: `cd backend && npm run dev`
2. Start the partners app: `cd kadu-partners && npm run dev`  
3. Open `http://localhost:5174` (or whichever port Vite assigns)
4. Enter one of the phone numbers above
5. Enter any 6-digit OTP (e.g. `000000`)

## Seed the accounts

Run this once after cloning and setting up the database:

```sh
cd backend && npx tsx scripts/seed-demo-accounts.ts
```

This is idempotent — safe to run again at any time.

## Staging

The same phone numbers work on staging.  
OTP bypass is active in staging when `DEV_BYPASS_OTP=true` is set.  
Ask the team lead for the staging URL and env confirmation.

## Notes

- Do not use these numbers in production.
- Do not commit `.env` files or copy credentials into PRs/tickets.
- The full list of test accounts across all apps is in `backend/docs/TEST_CREDENTIALS.md`.
