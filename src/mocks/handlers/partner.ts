/**
 * Partner profile handlers — read & update the authenticated partner.
 *
 * Phase 2 (onboarding) is the primary consumer.
 *
 * NOTE(backend-shape): the real backend may use a different path
 * (e.g. `/auth/partner/me` for read; PATCH on the same path) — confirm
 * when the OpenAPI spec lands.
 */

import { http, delay } from "msw";
import type { PartnerProfile } from "@/types/partner";
import { mockPartner } from "@/mocks/data";
import { envelope, envelopeError } from "@/mocks/envelope";

export const partnerHandlers = [
  http.get("/api/v1/partner/profile", async () => {
    await delay(150);
    return envelope<PartnerProfile>(mockPartner);
  }),

  http.patch("/api/v1/partner/profile", async ({ request }) => {
    await delay(300);
    let body: Partial<PartnerProfile>;
    try {
      body = (await request.json()) as Partial<PartnerProfile>;
    } catch {
      return envelopeError({
        code: "INVALID_BODY",
        message: "Request body must be valid JSON",
        status: 400,
      });
    }
    // Merge the patch shallowly. We don't persist across calls — just echo.
    const updated: PartnerProfile = { ...mockPartner, ...body };
    return envelope<PartnerProfile>(updated);
  }),
];
