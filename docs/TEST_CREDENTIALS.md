# Test Credentials — Kadu Partners

These accounts are for local development and staging only.

## Partner test accounts

Partners use **email/phone + password** (not OTP). This enables shared tablet use by shop staff.

| Account       | Phone             | Business                   | Status   |
| ------------- | ----------------- | -------------------------- | -------- |
| Miatta Konneh | `+1 555-000-5555` | Konneh Hardware & Supplies | APPROVED |
| Emmanuel Dolo | `+1 555-000-6666` | Dolo Electronics           | APPROVED |

## How to log in (local)

1. Start the partners app: `cd kadu-partners && npm run dev`  
2. Open `http://localhost:3002`
3. Select the **Phone** tab, choose the Liberia (+231) flag
4. Enter the number (digits only, e.g. `5550005555`)
5. Enter any password of 8+ characters (e.g. `TestPass123`)

**Note:** Partner auth is currently mocked in the frontend. The backend authentication endpoints are not yet implemented — see `BACKEND_SPEC.md` for the roadmap.

## Seed the accounts

Run this once after cloning and setting up the database:

```sh
cd backend && npx tsx scripts/seed-demo-accounts.ts
```

This creates the partner identities. Since partner auth is **mocked in the frontend**, you can log in immediately without additional setup.

This script is idempotent — safe to run again at any time.

## Staging

The same phone numbers work on staging using any 8+ character password.  
Partner auth is still mocked on staging — real backend endpoints will be added in phase 2.  
Ask the team lead for the staging URL.

## Implementation Status

⚠️ **Partner authentication is currently mocked in both dev and staging.**  
- Frontend: Login form accepts email/phone + password
- Backend: Endpoints not yet implemented
- Timeline: See `BACKEND_SPEC.md` for roadmap details

## Notes

- Do not use these numbers in production.
- Do not commit `.env` files or copy credentials into PRs/tickets.
- The full list of test accounts across all apps is in `backend/docs/TEST_CREDENTIALS.md`.
