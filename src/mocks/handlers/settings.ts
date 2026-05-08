/**
 * Settings handlers — general preferences (PR-9A), team management
 * (PR-9B), notifications (PR-9C).
 *
 * PR-9A scope: types live in `src/types/settings.ts`, mock data lives
 * in `src/mocks/data/index.ts`. Mutations update state in place so a
 * subsequent GET reflects the persisted change (matches the wallet /
 * reviews pattern).
 *
 * Team + Notifications still ship the original stub shapes inline —
 * PR-9B / PR-9C will move them out and add the missing endpoints
 * (PATCH/DELETE on team, mutate-in-place on notifications).
 *
 * NOTE(backend-shape): the field set is a guess. Confirm with design.
 */

import { http, delay } from "msw";
import { mockSettingsGeneral } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";
import type {
  CurrencyCode,
  SettingsGeneral,
} from "@/types/settings";

const VALID_CURRENCIES: readonly CurrencyCode[] = ["USD", "LRD"];

function isCurrency(value: unknown): value is CurrencyCode {
  return (
    typeof value === "string" &&
    (VALID_CURRENCIES as readonly string[]).includes(value)
  );
}

interface TeamMemberStub {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "MANAGER" | "ACCOUNTANT";
  status: "ACTIVE" | "PENDING";
  lastActiveAt?: string;
}

interface InviteBody {
  email: string;
  role: TeamMemberStub["role"];
}

interface NotificationPrefsStub {
  email: { orderUpdates: boolean; payoutAlerts: boolean; reviews: boolean };
  sms: { pickupReminders: boolean; returnRequests: boolean };
}

const team: TeamMemberStub[] = [
  {
    id: "tm-001",
    name: "Emmanuel Kollie",
    email: "info@monroviahardware.lr",
    role: "OWNER",
    status: "ACTIVE",
    lastActiveAt: "2026-05-06T17:30:00Z",
  },
];

const notifications: NotificationPrefsStub = {
  email: { orderUpdates: true, payoutAlerts: true, reviews: false },
  sms: { pickupReminders: true, returnRequests: true },
};

export const settingsHandlers = [
  // General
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
      // v1 only supports `"en"`. Any other code is a client bug.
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

  // Team — stubs; PR-9B replaces with real implementations.
  http.get("/api/v1/settings/team", async () => {
    await delay(140);
    return envelope<TeamMemberStub[]>(team);
  }),
  http.post("/api/v1/settings/team/invitations", async ({ request }) => {
    await delay(400);
    const body = (await request.json()) as InviteBody;
    if (typeof body.email !== "string" || !body.email.includes("@")) {
      return envelopeError({
        code: "INVALID_EMAIL",
        message: "A valid email address is required",
        status: 400,
      });
    }
    const invited: TeamMemberStub = {
      id: `tm-${Date.now()}`,
      name: "",
      email: body.email,
      role: body.role,
      status: "PENDING",
    };
    return envelope<TeamMemberStub>(invited, { status: 201 });
  }),

  // Notifications — stubs; PR-9C replaces with real implementations.
  http.get("/api/v1/settings/notifications", async () => {
    await delay(120);
    return envelope<NotificationPrefsStub>(notifications);
  }),
  http.patch("/api/v1/settings/notifications", async ({ request }) => {
    await delay(250);
    const patch = (await request.json()) as Partial<NotificationPrefsStub>;
    return envelope<NotificationPrefsStub>({
      ...notifications,
      ...patch,
      email: { ...notifications.email, ...(patch.email ?? {}) },
      sms: { ...notifications.sms, ...(patch.sms ?? {}) },
    });
  }),
];
