/**
 * Settings shell + General page integration — exercises the
 * horizontal sub-nav tabs, the redirect from `/settings` →
 * `/settings/general`, and the General page's three cards
 * (Account Information, Security, Preferences) against the real
 * MSW auth + settings handlers.
 *
 * Snapshot/restore mockSettingsGeneral between tests because PATCH
 * mutates it in place.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Navigate, Route, Routes } from "react-router-dom";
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
import { authHandlers } from "@/mocks/handlers/auth";
import { partnerHandlers } from "@/mocks/handlers/partner";
import { settingsHandlers } from "@/mocks/handlers/settings";
import { mockPartner, mockSettingsGeneral } from "@/mocks/data";
import { useAuthStore } from "@/stores/auth.store";
import type { SettingsGeneral } from "@/types/settings";
import { SettingsPage } from "./settings-page";
import { SettingsGeneralPage } from "./settings-general-page";
import { SettingsTeamPage } from "./settings-team-page";
import { SettingsNotificationsPage } from "./settings-notifications-page";

const server = setupServer(
  ...authHandlers,
  ...partnerHandlers,
  ...settingsHandlers,
);

const SETTINGS_SNAPSHOT: SettingsGeneral = JSON.parse(
  JSON.stringify(mockSettingsGeneral),
) as SettingsGeneral;

const initialAuthState = useAuthStore.getState();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockSettingsGeneral.displayName = SETTINGS_SNAPSHOT.displayName;
  mockSettingsGeneral.language = SETTINGS_SNAPSHOT.language;
  mockSettingsGeneral.timezone = SETTINGS_SNAPSHOT.timezone;
  mockSettingsGeneral.defaultCurrency = SETTINGS_SNAPSHOT.defaultCurrency;
  // Seed a deep clone of the partner so tests that mutate it (e.g.
  // Edit Info) don't bleed across cases.
  useAuthStore.setState({
    ...initialAuthState,
    partner: JSON.parse(JSON.stringify(mockPartner)),
  });
});
afterEach(() => {
  server.resetHandlers();
  useAuthStore.setState(initialAuthState);
});
afterAll(() => server.close());

function renderRoutes(initialEntries: string[] = ["/settings"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/settings" element={<SettingsPage />}>
            <Route
              index
              element={<Navigate to="/settings/general" replace />}
            />
            <Route path="general" element={<SettingsGeneralPage />} />
            <Route path="team" element={<SettingsTeamPage />} />
            <Route
              path="notifications"
              element={<SettingsNotificationsPage />}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ─── Shell + tabs ──────────────────────────────────────────────────────────

describe("Settings shell", () => {
  it("renders the title + subtitle", () => {
    renderRoutes();
    expect(
      screen.getByRole("heading", { level: 1, name: /^settings$/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/manage your shop preferences/i),
    ).toBeInTheDocument();
  });

  it("redirects /settings to /settings/general", async () => {
    renderRoutes(["/settings"]);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /account information/i }),
      ).toBeInTheDocument(),
    );
  });

  it("highlights the active tab with aria-current", () => {
    renderRoutes(["/settings/team"]);
    const nav = screen.getByRole("navigation", { name: /^settings$/i });
    const teamLink = within(nav).getByRole("link", { name: /team/i });
    expect(teamLink).toHaveAttribute("aria-current", "page");
    const generalLink = within(nav).getByRole("link", { name: /general/i });
    expect(generalLink).not.toHaveAttribute("aria-current", "page");
  });

  it("shows all three tabs", () => {
    renderRoutes();
    const nav = screen.getByRole("navigation", { name: /^settings$/i });
    expect(within(nav).getByRole("link", { name: /general/i })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /team/i })).toBeInTheDocument();
    expect(
      within(nav).getByRole("link", { name: /notifications/i }),
    ).toBeInTheDocument();
  });
});

// ─── Account Information card ──────────────────────────────────────────────

describe("Settings General — Account Information", () => {
  it("renders the partner's full name, email, phone, and role pill", async () => {
    renderRoutes();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /account information/i }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText(mockPartner.ownerName)).toBeInTheDocument();
    expect(screen.getByText(mockPartner.email)).toBeInTheDocument();
    expect(
      screen.getByText(mockPartner.businessPhone),
    ).toBeInTheDocument();
    // partner.role is "OWNER"; UI shows "Owner".
    expect(screen.getByText(/^Owner$/)).toBeInTheDocument();
  });

  it("Edit Info swaps to a form with the current values", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /account information/i }),
      ).toBeInTheDocument(),
    );
    await user.click(screen.getByRole("button", { name: /edit info/i }));

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    expect(nameInput.value).toBe(mockPartner.ownerName);
    const phoneInput = screen.getByLabelText(/phone number/i) as HTMLInputElement;
    expect(phoneInput.value).toBe(mockPartner.businessPhone);
    // Email is editable (pre-filled with the current address); Role
    // remains read-only since it's set at signup.
    expect(screen.getByLabelText(/^email$/i)).not.toHaveAttribute("readonly");
    expect(screen.getByLabelText(/^email$/i)).toHaveValue(mockPartner.email);
    expect(screen.getByLabelText(/^role$/i)).toHaveAttribute("readonly");
  });

  it("Cancel reverts the form without persisting", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /account information/i });
    await user.click(screen.getByRole("button", { name: /edit info/i }));

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, "Different Name");
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));

    // Read mode resumes with the original name.
    expect(screen.getByText(mockPartner.ownerName)).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name/i)).not.toBeInTheDocument();
  });

  it("blocks submit when the full name is too short", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /account information/i });
    await user.click(screen.getByRole("button", { name: /edit info/i }));

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, "A");
    expect(
      screen.getByText(/full name must be 2–80 characters/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /save changes/i }),
    ).toBeDisabled();
  });

  it("saves edited values, returns to read mode, and shows the success banner", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /account information/i });
    await user.click(screen.getByRole("button", { name: /edit info/i }));

    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement;
    await user.clear(nameInput);
    await user.type(nameInput, "Edited Owner Name");
    await user.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/account info updated/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // Auth store was patched.
    expect(useAuthStore.getState().partner?.ownerName).toBe("Edited Owner Name");
    // Read-mode shows the new value.
    expect(screen.getByText(/edited owner name/i)).toBeInTheDocument();
  });
});

// ─── Security card + Change Password dialog ────────────────────────────────

describe("Settings General — Security", () => {
  it("renders a Change Password CTA", async () => {
    renderRoutes();
    await screen.findByRole("heading", { name: /^security$/i });
    expect(
      screen.getByRole("button", { name: /change password/i }),
    ).toBeInTheDocument();
  });

  it("clicking Change Password opens the dialog", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /^security$/i });
    await user.click(
      screen.getByRole("button", { name: /change password/i }),
    );
    expect(
      await screen.findByRole("dialog", { name: /change password/i }),
    ).toBeInTheDocument();
  });

  it("Update button stays disabled until the form is valid + matching", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /^security$/i });
    await user.click(
      screen.getByRole("button", { name: /change password/i }),
    );
    const dialog = await screen.findByRole("dialog");

    const submit = within(dialog).getByRole("button", {
      name: /update password/i,
    });
    expect(submit).toBeDisabled();

    await user.type(within(dialog).getByLabelText(/^current password$/i), "currentpw1!");
    await user.type(within(dialog).getByLabelText(/^new password$/i), "S3cure!Password!");
    await user.type(
      within(dialog).getByLabelText(/^confirm new password$/i),
      "S3cure!Password!",
    );
    expect(submit).not.toBeDisabled();
  });

  it("submits a valid change, closes the dialog, and shows a success banner", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByRole("heading", { name: /^security$/i });
    await user.click(
      screen.getByRole("button", { name: /change password/i }),
    );
    const dialog = await screen.findByRole("dialog");

    await user.type(within(dialog).getByLabelText(/^current password$/i), "currentpw1!");
    await user.type(within(dialog).getByLabelText(/^new password$/i), "S3cure!Password!");
    await user.type(
      within(dialog).getByLabelText(/^confirm new password$/i),
      "S3cure!Password!",
    );
    await user.click(within(dialog).getByRole("button", { name: /update password/i }));

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(screen.getByText(/password updated/i)).toBeInTheDocument();
  });
});

// ─── Preferences card (auto-save) ──────────────────────────────────────────

describe("Settings General — Preferences", () => {
  it("loads the current language + currency", async () => {
    renderRoutes();
    await waitFor(() =>
      expect(screen.getByLabelText(/^language$/i)).toBeInTheDocument(),
    );
    expect((screen.getByLabelText(/^language$/i) as HTMLSelectElement).value).toBe(
      "en",
    );
    expect((screen.getByLabelText(/^currency$/i) as HTMLSelectElement).value).toBe(
      "USD",
    );
  });

  it("changing currency auto-saves + persists in the mock", async () => {
    const user = userEvent.setup();
    renderRoutes();
    // Wait for the select to load + become enabled (it stays
    // `disabled` while the GET is in flight).
    await waitFor(() => {
      const sel = screen.getByLabelText(/^currency$/i) as HTMLSelectElement;
      expect(sel).not.toBeDisabled();
    });
    const select = screen.getByLabelText(/^currency$/i) as HTMLSelectElement;
    await user.selectOptions(select, "LRD");

    await waitFor(
      () => {
        expect(mockSettingsGeneral.defaultCurrency).toBe("LRD");
      },
      { timeout: 4000 },
    );
  });
});
