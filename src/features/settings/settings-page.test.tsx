/**
 * Settings shell + General page integration — exercises the sub-nav,
 * the redirect from `/settings` → `/settings/general`, and the General
 * page's preferences form + change-password form against the real MSW
 * auth + settings handlers. Snapshot/restore mockSettingsGeneral
 * between tests because PATCH mutates it in place.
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
import { settingsHandlers } from "@/mocks/handlers/settings";
import { mockPartner, mockSettingsGeneral } from "@/mocks/data";
import { useAuthStore } from "@/stores/auth.store";
import type { SettingsGeneral } from "@/types/settings";
import { SettingsPage } from "./settings-page";
import { SettingsGeneralPage } from "./settings-general-page";
import { SettingsTeamPage } from "./settings-team-page";
import { SettingsNotificationsPage } from "./settings-notifications-page";

const server = setupServer(...authHandlers, ...settingsHandlers);

const SETTINGS_SNAPSHOT: SettingsGeneral = JSON.parse(
  JSON.stringify(mockSettingsGeneral),
) as SettingsGeneral;

const initialAuthState = useAuthStore.getState();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  // Restore mockSettingsGeneral fields one-by-one (it's a const ref).
  mockSettingsGeneral.displayName = SETTINGS_SNAPSHOT.displayName;
  mockSettingsGeneral.language = SETTINGS_SNAPSHOT.language;
  mockSettingsGeneral.timezone = SETTINGS_SNAPSHOT.timezone;
  mockSettingsGeneral.defaultCurrency = SETTINGS_SNAPSHOT.defaultCurrency;
  // Seed the auth store with the canonical partner so the General
  // page's "Business email" read-only field has a value.
  useAuthStore.setState({ ...initialAuthState, partner: mockPartner });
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
    // The General page renders an h2 "Business preferences" once it
    // resolves, which the redirect lands us on.
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /business preferences/i }),
      ).toBeInTheDocument();
    });
  });

  it("highlights the active sub-route in the rail", () => {
    renderRoutes(["/settings/team"]);
    const nav = screen.getByRole("navigation", { name: /^settings$/i });
    const teamLink = within(nav).getByRole("link", { name: /team/i });
    expect(teamLink).toHaveAttribute("aria-current", "page");
    const generalLink = within(nav).getByRole("link", { name: /general/i });
    expect(generalLink).not.toHaveAttribute("aria-current", "page");
  });

  it("shows all three sub-nav items", () => {
    renderRoutes();
    const nav = screen.getByRole("navigation", { name: /^settings$/i });
    expect(within(nav).getByRole("link", { name: /general/i })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: /team/i })).toBeInTheDocument();
    expect(
      within(nav).getByRole("link", { name: /notifications/i }),
    ).toBeInTheDocument();
  });

  it("renders the Team placeholder when navigating to /settings/team", async () => {
    renderRoutes(["/settings/team"]);
    expect(
      screen.getByRole("heading", { name: /team management/i }),
    ).toBeInTheDocument();
  });

  it("renders the Notifications placeholder when navigating there", () => {
    renderRoutes(["/settings/notifications"]);
    expect(
      screen.getByRole("heading", { name: /notification preferences/i }),
    ).toBeInTheDocument();
  });
});

describe("Settings General — Business preferences", () => {
  it("loads the mock settings into the form fields", async () => {
    renderRoutes();
    await waitFor(() => {
      const input = screen.getByLabelText(/^display name$/i) as HTMLInputElement;
      expect(input.value).toBe(SETTINGS_SNAPSHOT.displayName);
    });
    const businessEmail = screen.getByLabelText(
      /^business email$/i,
    ) as HTMLInputElement;
    expect(businessEmail.value).toBe(mockPartner.email);
    expect(businessEmail).toHaveAttribute("readonly");
  });

  it("Save changes is disabled until the form is dirty", async () => {
    renderRoutes();
    await waitFor(() => {
      expect(screen.getByLabelText(/^display name$/i)).toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: /^save changes$/i }),
    ).toBeDisabled();
  });

  it("blocks submit when the display name is too short", async () => {
    const user = userEvent.setup();
    renderRoutes();
    const input = await screen.findByLabelText(/^display name$/i);
    await user.clear(input);
    await user.type(input, "A");
    expect(
      screen.getByText(/display name must be 2–80 characters/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^save changes$/i }),
    ).toBeDisabled();
  });

  it("submits changes, persists in place, and shows a success banner", async () => {
    const user = userEvent.setup();
    renderRoutes();
    const input = (await screen.findByLabelText(
      /^display name$/i,
    )) as HTMLInputElement;
    await user.clear(input);
    await user.type(input, "Monrovia Hardware Co.");

    const submit = screen.getByRole("button", { name: /^save changes$/i });
    expect(submit).not.toBeDisabled();
    await user.click(submit);

    await waitFor(
      () => {
        expect(screen.getByText(/preferences saved/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // Persistence: mock data was mutated in place.
    expect(mockSettingsGeneral.displayName).toBe("Monrovia Hardware Co.");
    // Form is no longer dirty after the success refresh.
    expect(submit).toBeDisabled();
  });

  it("surfaces a server validation error inline", async () => {
    const user = userEvent.setup();
    renderRoutes();
    const input = (await screen.findByLabelText(
      /^display name$/i,
    )) as HTMLInputElement;

    // Simulate a value that would normally bypass client validation
    // (e.g. an exact 2-char name) but reject server-side. Override the
    // handler instead of guessing the boundary.
    const { http } = await import("msw");
    const { envelopeError } = await import("@/mocks/envelope");
    server.use(
      http.patch("/api/v1/settings/general", () =>
        envelopeError({
          code: "INVALID_DISPLAY_NAME",
          message: "Display name must be 2–80 characters",
          status: 400,
        }),
      ),
    );

    await user.clear(input);
    await user.type(input, "Updated Name");
    await user.click(screen.getByRole("button", { name: /^save changes$/i }));

    await waitFor(
      () => {
        expect(
          screen.getByText(/display name must be 2–80 characters/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it("changes the default currency and persists it", async () => {
    const user = userEvent.setup();
    renderRoutes();
    const select = (await screen.findByLabelText(
      /^default currency$/i,
    )) as HTMLSelectElement;
    expect(select.value).toBe("USD");
    await user.selectOptions(select, "LRD");
    await user.click(screen.getByRole("button", { name: /^save changes$/i }));
    await waitFor(
      () => {
        expect(screen.getByText(/preferences saved/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(mockSettingsGeneral.defaultCurrency).toBe("LRD");
  });
});

describe("Settings General — Change password", () => {
  async function fillPasswords(
    user: ReturnType<typeof userEvent.setup>,
    current: string,
    next: string,
    confirm: string,
  ) {
    await user.type(screen.getByLabelText(/^current password$/i), current);
    await user.type(screen.getByLabelText(/^new password$/i), next);
    await user.type(screen.getByLabelText(/^confirm new password$/i), confirm);
  }

  it("Update button stays disabled until all fields are valid + matching", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByLabelText(/^current password$/i);

    const submit = screen.getByRole("button", { name: /^update password$/i });
    expect(submit).toBeDisabled();

    // Fill in but keep new < 12 chars (strength meter rule) → still
    // disabled.
    await fillPasswords(user, "currentpw1!", "short", "short");
    expect(submit).toBeDisabled();

    // Now satisfy the meter (12+ chars, mixed cases, digit, special).
    await user.clear(screen.getByLabelText(/^new password$/i));
    await user.clear(screen.getByLabelText(/^confirm new password$/i));
    await user.type(
      screen.getByLabelText(/^new password$/i),
      "S3cure!Password!",
    );
    await user.type(
      screen.getByLabelText(/^confirm new password$/i),
      "S3cure!Password!",
    );
    expect(submit).not.toBeDisabled();
  });

  it("rejects mismatched confirm with an inline error", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByLabelText(/^current password$/i);

    await fillPasswords(user, "currentpw1!", "S3cure!Password!", "Different1!");
    expect(screen.getByText(/passwords don't match/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^update password$/i }),
    ).toBeDisabled();
  });

  it("blocks submission when new === current (client-side)", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByLabelText(/^current password$/i);

    await fillPasswords(
      user,
      "S3cure!Password!",
      "S3cure!Password!",
      "S3cure!Password!",
    );
    expect(
      screen.getByText(/new password must differ from the current one/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /^update password$/i }),
    ).toBeDisabled();
  });

  it("submits a valid change and clears the form", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByLabelText(/^current password$/i);

    await fillPasswords(
      user,
      "currentpw1!",
      "S3cure!Password!",
      "S3cure!Password!",
    );
    await user.click(
      screen.getByRole("button", { name: /^update password$/i }),
    );

    await waitFor(
      () => {
        expect(screen.getByText(/password updated/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // The form was cleared on success.
    expect(
      (screen.getByLabelText(/^current password$/i) as HTMLInputElement).value,
    ).toBe("");
    expect(
      (screen.getByLabelText(/^new password$/i) as HTMLInputElement).value,
    ).toBe("");
  });

  it("surfaces 401 INVALID_CURRENT_PASSWORD inline", async () => {
    const user = userEvent.setup();
    renderRoutes();
    await screen.findByLabelText(/^current password$/i);

    // The mock auth handler rejects current passwords < 8 chars as
    // "incorrect" until H7 lands. Pad the new password to clear the
    // strength meter.
    await fillPasswords(
      user,
      "wrong",
      "S3cure!Password!",
      "S3cure!Password!",
    );
    // Client-side gate for current min length:
    // The form gates only on length>0; the auth handler returns 401.
    await user.click(
      screen.getByRole("button", { name: /^update password$/i }),
    );

    await waitFor(
      () => {
        expect(
          screen.getByText(/current password is incorrect/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });
});
