/**
 * Settings handlers — general preferences (PR-9A), team management
 * (PR-9B), notifications (PR-9C).
 *
 * Mock data lives in `src/mocks/data/index.ts` so tests can
 * snapshot/restore. Mutations update state in place so a subsequent
 * GET reflects the persisted change (matches the wallet / reviews
 * pattern).
 *
 * Notifications still ship the original stub shape inline — PR-9C
 * will move it out and harden the PATCH to mutate-in-place.
 *
 * NOTE(backend-shape): the field set is a guess. Confirm with design.
 */

import { http, delay } from "msw";
import {
  mockInvitations,
  mockNotificationPrefs,
  mockSettingsGeneral,
  mockTeam,
} from "@/mocks/data";
import { envelope, envelopeError, envelopeNoContent } from "@/mocks/envelope";
import type {
  CurrencyCode,
  EmailNotificationKey,
  Invitation,
  InviteResponse,
  NotificationPrefs,
  SettingsGeneral,
  SmsNotificationKey,
  TeamMember,
  TeamRole,
} from "@/types/settings";

const VALID_CURRENCIES: readonly CurrencyCode[] = ["USD", "LRD"];
const INVITABLE_ROLES: readonly TeamRole[] = ["MANAGER", "ACCOUNTANT"];
const ALL_ROLES: readonly TeamRole[] = ["OWNER", "MANAGER", "ACCOUNTANT"];

/** Invitation lifetime (7 days) — matches the doc-flagged default. */
const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function isCurrency(value: unknown): value is CurrencyCode {
  return (
    typeof value === "string" &&
    (VALID_CURRENCIES as readonly string[]).includes(value)
  );
}

function isInvitableRole(value: unknown): value is TeamRole {
  return (
    typeof value === "string" &&
    (INVITABLE_ROLES as readonly string[]).includes(value)
  );
}

function isTeamRole(value: unknown): value is TeamRole {
  return (
    typeof value === "string" &&
    (ALL_ROLES as readonly string[]).includes(value)
  );
}

/**
 * Refuse changes that would leave zero ACTIVE owners. Pending owners
 * don't count — there's no such thing in v1 (the invite dialog only
 * offers Manager / Accountant) but the check is written defensively.
 */
function wouldLeaveNoOwner(
  team: readonly TeamMember[],
  changedId: string,
  newRole: TeamRole | null,
): boolean {
  const remainingOwners = team.filter(
    (m) =>
      m.status === "ACTIVE" &&
      m.role === "OWNER" &&
      // If we're patching this row, use the new role (null = removing).
      (m.id !== changedId || newRole === "OWNER"),
  );
  return remainingOwners.length === 0;
}

interface InviteBody {
  email: string;
  role: TeamRole;
}

interface PatchTeamBody {
  role: TeamRole;
}

const EMAIL_NOTIFICATION_KEYS: readonly EmailNotificationKey[] = [
  "orderUpdates",
  "payoutAlerts",
  "reviews",
];
const SMS_NOTIFICATION_KEYS: readonly SmsNotificationKey[] = [
  "pickupReminders",
  "returnRequests",
];

function isEmailNotificationKey(value: string): value is EmailNotificationKey {
  return (EMAIL_NOTIFICATION_KEYS as readonly string[]).includes(value);
}
function isSmsNotificationKey(value: string): value is SmsNotificationKey {
  return (SMS_NOTIFICATION_KEYS as readonly string[]).includes(value);
}

/**
 * Validate a per-channel partial. Returns an error `Response` to send
 * back, or `null` when the patch is well-formed. Pulled out of the
 * PATCH handler so each channel's loop doesn't pile cognitive
 * complexity on the request handler itself.
 */
function validateChannelPatch(
  channelName: "email" | "SMS",
  patch: Record<string, unknown> | undefined,
  isKey: (k: string) => boolean,
): Response | null {
  if (patch === undefined) return null;
  for (const [k, v] of Object.entries(patch)) {
    if (!isKey(k)) {
      return envelopeError({
        code: "INVALID_NOTIFICATION_KEY",
        message: `Unknown ${channelName} notification key: ${k}`,
        status: 400,
      });
    }
    if (typeof v !== "boolean") {
      return envelopeError({
        code: "INVALID_NOTIFICATION_VALUE",
        message: `Notification values must be boolean (got ${typeof v} for ${k})`,
        status: 400,
      });
    }
  }
  return null;
}

export const settingsHandlers = [
  // ─── General ──────────────────────────────────────────────────────────────
  http.get("/api/v1/settings/general", async () => {
    await delay(120);
    return envelope<SettingsGeneral>(mockSettingsGeneral);
  }),
  http.patch("/api/v1/settings/general", async ({ request }) => {
    await delay(250);
    const patch = (await request.json()) as Partial<SettingsGeneral>;

    if (patch.displayName !== undefined) {
      const trimmed = patch.displayName.trim();
      if (trimmed.length < 2 || trimmed.length > 80) {
        return envelopeError({
          code: "INVALID_DISPLAY_NAME",
          message: "Display name must be 2–80 characters",
          status: 400,
        });
      }
      mockSettingsGeneral.displayName = trimmed;
    }
    if (patch.language !== undefined) {
      if (patch.language !== "en") {
        return envelopeError({
          code: "INVALID_LANGUAGE",
          message: `Unsupported language: ${patch.language}`,
          status: 400,
        });
      }
      mockSettingsGeneral.language = patch.language;
    }
    if (patch.timezone !== undefined) {
      const tz = patch.timezone.trim();
      if (tz.length === 0) {
        return envelopeError({
          code: "INVALID_TIMEZONE",
          message: "Timezone is required",
          status: 400,
        });
      }
      mockSettingsGeneral.timezone = tz;
    }
    if (patch.defaultCurrency !== undefined) {
      if (!isCurrency(patch.defaultCurrency)) {
        return envelopeError({
          code: "INVALID_CURRENCY",
          message: `Unsupported currency: ${patch.defaultCurrency}`,
          status: 400,
        });
      }
      mockSettingsGeneral.defaultCurrency = patch.defaultCurrency;
    }

    return envelope<SettingsGeneral>(mockSettingsGeneral);
  }),

  // ─── Team ─────────────────────────────────────────────────────────────────
  http.get("/api/v1/settings/team", async () => {
    await delay(140);
    return envelope<TeamMember[]>(mockTeam);
  }),

  // Invite a team member. Appends a PENDING row + persists an
  // Invitation with a token + URL. Returns both so the dialog can
  // surface the URL for the partner to share manually.
  http.post("/api/v1/settings/team/invitations", async ({ request }) => {
    await delay(400);
    const body = (await request.json()) as InviteBody;

    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (email.length === 0 || !email.includes("@")) {
      return envelopeError({
        code: "INVALID_EMAIL",
        message: "A valid email address is required",
        status: 400,
      });
    }
    if (!isInvitableRole(body.role)) {
      return envelopeError({
        code: "INVALID_ROLE",
        message: "Role must be MANAGER or ACCOUNTANT",
        status: 400,
      });
    }
    const lowercased = email.toLowerCase();
    if (
      mockTeam.some((m) => m.email.trim().toLowerCase() === lowercased)
    ) {
      return envelopeError({
        code: "EMAIL_TAKEN",
        message: "Someone with that email is already on your team",
        status: 409,
      });
    }

    const id = `tm-${Date.now()}`;
    // crypto.randomUUID is sufficient for a mock token — sonarjs flags
    // Math.random for security-sensitive use; UUIDv4 satisfies both
    // uniqueness + the linter without pulling in any deps.
    const token = `inv-${crypto.randomUUID()}`;
    const now = new Date();
    const member: TeamMember = {
      id,
      name: "",
      email,
      role: body.role,
      status: "PENDING",
    };
    const invitation: Invitation = {
      token,
      memberId: id,
      url: `/invite/${token}`,
      expiresAt: new Date(now.getTime() + INVITE_TTL_MS).toISOString(),
      createdAt: now.toISOString(),
    };

    mockTeam.push(member);
    mockInvitations.push(invitation);

    return envelope<InviteResponse>({ member, invitation }, { status: 201 });
  }),

  // Change a team member's role.
  http.patch("/api/v1/settings/team/:id", async ({ params, request }) => {
    await delay(300);
    const id = params.id as string;
    const idx = mockTeam.findIndex((m) => m.id === id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Team member not found",
        status: 404,
      });
    }
    const body = (await request.json()) as PatchTeamBody;
    if (!isTeamRole(body.role)) {
      return envelopeError({
        code: "INVALID_ROLE",
        message: `Unsupported role: ${String(body.role)}`,
        status: 400,
      });
    }
    if (wouldLeaveNoOwner(mockTeam, id, body.role)) {
      return envelopeError({
        code: "LAST_OWNER",
        message: "At least one owner must remain on the team",
        status: 400,
      });
    }
    const updated: TeamMember = { ...mockTeam[idx], role: body.role };
    mockTeam[idx] = updated;
    return envelope<TeamMember>(updated);
  }),

  // Remove a team member or revoke a pending invitation.
  http.delete("/api/v1/settings/team/:id", async ({ params }) => {
    await delay(300);
    const id = params.id as string;
    const idx = mockTeam.findIndex((m) => m.id === id);
    if (idx < 0) {
      return envelopeError({
        code: "NOT_FOUND",
        message: "Team member not found",
        status: 404,
      });
    }
    if (wouldLeaveNoOwner(mockTeam, id, null)) {
      return envelopeError({
        code: "LAST_OWNER",
        message: "At least one owner must remain on the team",
        status: 400,
      });
    }
    mockTeam.splice(idx, 1);
    // Best-effort cleanup of any associated invitation token.
    const inviteIdx = mockInvitations.findIndex((i) => i.memberId === id);
    if (inviteIdx >= 0) mockInvitations.splice(inviteIdx, 1);
    return envelopeNoContent();
  }),

  // ─── Notifications ───────────────────────────────────────────────────────
  http.get("/api/v1/settings/notifications", async () => {
    await delay(120);
    return envelope<NotificationPrefs>(mockNotificationPrefs);
  }),
  // PATCH accepts a partial { email?, sms? } where each channel is a
  // partial key→bool map. Unknown keys reject 400 INVALID_NOTIFICATION_KEY;
  // non-bool values reject 400 INVALID_NOTIFICATION_VALUE. Mutates
  // mockNotificationPrefs in place.
  http.patch("/api/v1/settings/notifications", async ({ request }) => {
    await delay(250);
    const patch = (await request.json()) as Partial<{
      email: Partial<Record<string, unknown>>;
      sms: Partial<Record<string, unknown>>;
    }>;

    const emailErr = validateChannelPatch(
      "email",
      patch.email,
      isEmailNotificationKey,
    );
    if (emailErr) return emailErr;
    const smsErr = validateChannelPatch(
      "SMS",
      patch.sms,
      isSmsNotificationKey,
    );
    if (smsErr) return smsErr;

    if (patch.email !== undefined) {
      Object.assign(mockNotificationPrefs.email, patch.email);
    }
    if (patch.sms !== undefined) {
      Object.assign(mockNotificationPrefs.sms, patch.sms);
    }
    return envelope<NotificationPrefs>(mockNotificationPrefs);
  }),
];
