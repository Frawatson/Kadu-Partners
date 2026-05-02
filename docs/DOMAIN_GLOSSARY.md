# Domain Glossary (Kadû)

This is the vocabulary that the backend, UI, and AI agents must use consistently.

---

## Identity, roles, profiles

- **Identity**: the core account keyed by verified phone/email (UUID). Owns auth + sessions.
- **Role Profile**: role-specific data attached to an Identity.
  - CustomerProfile
  - ContractorProfile
  - PartnerBusinessProfile
- **Session Version**: integer on Identity, incremented on security events (phone change). Tokens minted with old version are invalid.
- **Trust Tier**: progression level (NEW_USER → ESTABLISHED → TRUSTED) based on completed jobs and account age.
- **Profile Readiness**: check that user has verified email + profile photo before platform actions.

(One identity can have multiple profiles, but Kadû apps are role-separated.)

---

## Security and verification

- **Phone Change Flow**: step-up verification requiring OTP on both current and new phone before updating.
- **Email Verification Token**: SHA-256 hashed token with 7-day expiry for email verification links.
- **Security Event**: immutable audit log entry for sensitive actions (phone change, session wipe, withdrawal block).
- **Withdrawal Freeze**: temporary block on withdrawals after phone change (configurable, default 7 days).
- **PolicyConfig**: DB-backed configuration for platform policies (email requirements, trust thresholds, etc.).

---

## Jobs, offers, and assignment

- **Job**: the work request created by a Customer (poster). Includes schedule + approximate location.
- **Poster**: job.posterIdentityId (owner of job posting).
- **Contact Person**: on-site coordinator for remote posting (name + phone). May not be an app user.
- **Meeting Point Text**: free text directions/landmarks. Hidden until contractor is assigned.

- **Offer Thread**: a negotiation thread (versioned counter-offers).
- **Offer Version**: each counter creates a new offer version; previous versions are immutable.
- **Offer Expiry**: offer/counter expires after a configured window (prevents stale acceptance).

- **Assigned Contractor**: job.assignedContractorIdentityId.
- **Task Filled**: job is locked from new offers once contractor selected (MVP).

---

## Work, proof, and outcomes

- **Start Code**: single-use 6-digit crypto-random code. Auto-generated at ASSIGNED time and stored on the Job. The start code is the **source of truth for physical presence** — if the contractor enters the correct code (even hours later when they regain connectivity), it proves they met the poster/contact person. Code has no expiry; it is consumed once verified.
- **Start Verification**: contractor submits the 6-digit code via API. Transitions job ASSIGNED → IN_PROGRESS. Sets `startConfirmedAt`.
- **Work Submission**: contractor submits proof bundle (notes + attachment IDs for photos/videos). Creates a `WorkSubmission` record. Transitions job IN_PROGRESS → WORK_SUBMITTED on first submission.
- **Revision Request**: customer rejects a work submission with reasons. Contractor can resubmit new proof. Transitions job WORK_SUBMITTED → IN_PROGRESS.
- **Work Approval**: customer approves the latest work submission. Transitions job WORK_SUBMITTED → APPROVED. Triggers ledger events (escrow release, fee deduction). Also fires auto-approval timer if customer doesn't respond.
- **Auto-Approval**: if the customer does not approve or dispute within a configurable window (48h for jobs <$100, 72h for ≥$100), the work is auto-approved. Sets `autoApprovedAt`.
- **No-Show**: detected by absence of start code verification, NOT by customer claims. After a configurable grace period (45 min) + soft-flag window (4h), a support case is auto-created. No auto-penalties. Start code verification at any point before case resolution auto-closes the no-show case.

- **Case**: support/dispute object tied to a job (no-show, dispute, abuse, etc.).
- **Evidence Bundle**: structured attachments + notes stored on a case for review.

---

## Money and ledger

- **Escrow**: customer funds the job; funds are reserved/held until approved or auto-approved.
- **Ledger Group**: `ledgerGroupId` links all ledger entries for a single event (fund, approve, refund, payout).
- **Hold**: temporary delay before payout (new contractor holds, dispute holds, profit sweep holds).
- **Clearing**: point at which funds are considered safe enough for payout/sweep.

- **Wallet (contractor)**: shows balance; underlying currency is USD for MVP.
- **Payout Tier**: tier-driven limits/holds based on trust (jobs completed, verification, risk).

---

## Shop / partner materials

- **Partner Item**: catalog item sold by a PartnerBusiness.
- **Job-linked Cart**: cart attached to a job so everyone sees needed materials.
- **Materials Margin**: internal markup; customer sees a single item price (no explicit "margin" line item).

---

## Risk, quality, and trust signals

- **Reliability score**: punctuality + no-show rate + cancellation patterns.
- **Professionalism score**: dispute frequency + behavior + communication.
- **Risk event**: logged signal (off-platform attempt, spam, repeated cancellations, etc.) for enforcement.

---
