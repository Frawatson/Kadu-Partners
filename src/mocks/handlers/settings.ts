/**
 * Settings handlers — general preferences, team management, notifications.
 *
 * Phase 9 (Settings) is the consumer. Stub data only — no settings types
 * are defined yet; Phase 9 should add `src/types/settings.ts` and replace
 * the inline shapes below.
 *
 * NOTE(backend-shape): the field set is a guess. Confirm with design.
 */

import { http, delay } from "msw";
import { envelope, envelopeError } from "@/mocks/envelope";

interface GeneralSettings {
  language: "en";
  timezone: string;
  defaultCurrency: "USD" | "LRD";
}

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "OWNER" | "MANAGER" | "ACCOUNTANT";
  status: "ACTIVE" | "PENDING";
  lastActiveAt?: string;
}

interface InviteBody {
  email: string;
  role: TeamMember["role"];
}

interface NotificationPrefs {
  email: { orderUpdates: boolean; payoutAlerts: boolean; reviews: boolean };
  sms: { pickupReminders: boolean; returnRequests: boolean };
}

const general: GeneralSettings = {
  language: "en",
  timezone: "Africa/Monrovia",
  defaultCurrency: "USD",
};

const team: TeamMember[] = [
  {
    id: "tm-001",
    name: "Emmanuel Kollie",
    email: "info@monroviahardware.lr",
    role: "OWNER",
    status: "ACTIVE",
    lastActiveAt: "2026-05-06T17:30:00Z",
  },
];

const notifications: NotificationPrefs = {
  email: { orderUpdates: true, payoutAlerts: true, reviews: false },
  sms: { pickupReminders: true, returnRequests: true },
};

export const settingsHandlers = [
  // General
  http.get("/api/v1/settings/general", async () => {
    await delay(120);
    return envelope<GeneralSettings>(general);
  }),
  http.patch("/api/v1/settings/general", async ({ request }) => {
    await delay(250);
    const patch = (await request.json()) as Partial<GeneralSettings>;
    return envelope<GeneralSettings>({ ...general, ...patch });
  }),

  // Team
  http.get("/api/v1/settings/team", async () => {
    await delay(140);
    return envelope<TeamMember[]>(team);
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
    const invited: TeamMember = {
      id: `tm-${Date.now()}`,
      name: "",
      email: body.email,
      role: body.role,
      status: "PENDING",
    };
    return envelope<TeamMember>(invited, { status: 201 });
  }),

  // Notifications
  http.get("/api/v1/settings/notifications", async () => {
    await delay(120);
    return envelope<NotificationPrefs>(notifications);
  }),
  http.patch("/api/v1/settings/notifications", async ({ request }) => {
    await delay(250);
    const patch = (await request.json()) as Partial<NotificationPrefs>;
    return envelope<NotificationPrefs>({
      ...notifications,
      ...patch,
      email: { ...notifications.email, ...(patch.email ?? {}) },
      sms: { ...notifications.sms, ...(patch.sms ?? {}) },
    });
  }),
];
