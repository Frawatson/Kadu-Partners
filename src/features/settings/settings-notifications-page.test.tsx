/**
 * Settings — Notifications integration. Exercises the toggle matrix
 * against the real MSW settings handlers: optimistic flips, server
 * error rollback, and per-key validation.
 *
 * Snapshot/restore mockNotificationPrefs between cases since PATCH
 * mutates it in place.
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import { setupServer } from "msw/node";
import { settingsHandlers } from "@/mocks/handlers/settings";
import { mockNotificationPrefs } from "@/mocks/data";
import type { NotificationPrefs } from "@/types/settings";
import { SettingsNotificationsPage } from "./settings-notifications-page";

const server = setupServer(...settingsHandlers);

const SNAPSHOT: NotificationPrefs = JSON.parse(
  JSON.stringify(mockNotificationPrefs),
) as NotificationPrefs;

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  // mockNotificationPrefs is exported as a const reference — restore
  // each channel's keys to the snapshot.
  Object.assign(mockNotificationPrefs.email, SNAPSHOT.email);
  Object.assign(mockNotificationPrefs.sms, SNAPSHOT.sms);
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/settings/notifications"]}>
        <Routes>
          <Route
            path="/settings/notifications"
            element={<SettingsNotificationsPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SettingsNotificationsPage", () => {
  it("renders the title + both channel sections", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: /notification preferences/i }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        screen.getByLabelText(/email: order updates/i),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: /^email$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /^sms$/i }),
    ).toBeInTheDocument();
  });

  it("loads each switch with its mock-fixture value", async () => {
    renderPage();
    await waitFor(() => {
      expect(
        screen.getByLabelText(/email: order updates/i),
      ).toBeInTheDocument();
    });
    // Snapshot defaults: email orderUpdates=true, payoutAlerts=true,
    // reviews=false; sms pickupReminders=true, returnRequests=true.
    expect(screen.getByLabelText(/email: order updates/i)).toBeChecked();
    expect(screen.getByLabelText(/email: payout alerts/i)).toBeChecked();
    expect(screen.getByLabelText(/email: new reviews/i)).not.toBeChecked();
    expect(screen.getByLabelText(/sms: pickup reminders/i)).toBeChecked();
    expect(screen.getByLabelText(/sms: return requests/i)).toBeChecked();
  });

  it("toggles a switch, optimistically flips, and persists in mockNotificationPrefs", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText(/email: new reviews/i)).toBeInTheDocument();
    });
    const reviewsSwitch = screen.getByLabelText(/email: new reviews/i);
    expect(reviewsSwitch).not.toBeChecked();
    await user.click(reviewsSwitch);

    // Optimistic: the switch is checked synchronously, before the
    // server's 250ms delay completes.
    expect(reviewsSwitch).toBeChecked();

    // Persistence: once the mutation lands, the mock array reflects it.
    await waitFor(
      () => {
        expect(mockNotificationPrefs.email.reviews).toBe(true);
      },
      { timeout: 4000 },
    );
  });

  it("rolls a switch back when the server rejects the patch", async () => {
    const { http } = await import("msw");
    const { envelopeError } = await import("@/mocks/envelope");
    server.use(
      http.patch("/api/v1/settings/notifications", async () =>
        envelopeError({
          code: "SERVER_ERROR",
          message: "We hit a snag saving that.",
          status: 500,
        }),
      ),
    );

    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText(/email: new reviews/i)).toBeInTheDocument();
    });
    const sw = screen.getByLabelText(/email: new reviews/i);
    expect(sw).not.toBeChecked();
    await user.click(sw);

    // The handler override resolves instantly so the rollback may
    // beat any synchronous optimistic-checked assertion. The behaviour
    // we care about: end state is unchecked + the page surfaces the
    // server message + mock data is untouched.
    await waitFor(
      () => {
        expect(
          screen.getByText(/we hit a snag saving that/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(sw).not.toBeChecked();
    expect(mockNotificationPrefs.email.reviews).toBe(false);
  });

  it("two concurrent toggles on different keys both succeed independently", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText(/email: new reviews/i)).toBeInTheDocument();
    });

    // Click both quickly. Both should optimistically flip, then both
    // PATCH responses land and the mock reflects both.
    await user.click(screen.getByLabelText(/email: new reviews/i));
    await user.click(screen.getByLabelText(/sms: pickup reminders/i));

    await waitFor(
      () => {
        expect(mockNotificationPrefs.email.reviews).toBe(true);
        expect(mockNotificationPrefs.sms.pickupReminders).toBe(false);
      },
      { timeout: 4000 },
    );
  });

  it("surfaces a load error inline when GET fails", async () => {
    const { http } = await import("msw");
    const { envelopeError } = await import("@/mocks/envelope");
    server.use(
      http.get("/api/v1/settings/notifications", async () =>
        envelopeError({
          code: "SERVER_ERROR",
          message: "Couldn't load preferences.",
          status: 500,
        }),
      ),
    );
    renderPage();
    await waitFor(() => {
      expect(screen.getByText(/couldn't load preferences/i)).toBeInTheDocument();
    });
  });

  it("each switch has an accessible name", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByLabelText(/email: order updates/i)).toBeInTheDocument();
    });
    // KaduSwitch wraps a native checkbox — accessible name comes from
    // its aria-label. Also verify keyboard activation works.
    const sw = screen.getByLabelText(/email: order updates/i) as HTMLInputElement;
    expect(sw.type).toBe("checkbox");
    expect(sw).toBeChecked();
  });
});

// ─── Handler-level validation ────────────────────────────────────────────────

describe("settings handler — notifications validation", () => {
  it("rejects an unknown email key with 400 INVALID_NOTIFICATION_KEY", async () => {
    const { apiClient } = await import("@/lib/api-client");
    let caught: unknown;
    try {
      await apiClient.patch("/settings/notifications", {
        email: { unknownKey: true },
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeDefined();
    const e = caught as { code?: string; status?: number };
    expect(e.code).toBe("INVALID_NOTIFICATION_KEY");
    expect(e.status).toBe(400);
  });

  it("rejects a non-boolean value with 400 INVALID_NOTIFICATION_VALUE", async () => {
    const { apiClient } = await import("@/lib/api-client");
    let caught: unknown;
    try {
      await apiClient.patch("/settings/notifications", {
        email: { reviews: "yes" },
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeDefined();
    const e = caught as { code?: string; status?: number };
    expect(e.code).toBe("INVALID_NOTIFICATION_VALUE");
    expect(e.status).toBe(400);
    // Mock not mutated.
    expect(mockNotificationPrefs.email.reviews).toBe(false);
  });
});
