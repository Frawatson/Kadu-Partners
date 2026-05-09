/**
 * Settings — Team integration — exercises the team list, invite
 * dialog (form + success step), role change, remove, and last-owner
 * guard against the real MSW settings handlers.
 *
 * Snapshot/restore mockTeam + mockInvitations between cases because
 * the handlers mutate them in place.
 */

import { render, screen, waitFor, within } from "@testing-library/react";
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
import { mockInvitations, mockTeam } from "@/mocks/data";
import type { Invitation, TeamMember } from "@/types/settings";
import { SettingsTeamPage } from "./settings-team-page";

const server = setupServer(...settingsHandlers);

const TEAM_SNAPSHOT: TeamMember[] = JSON.parse(
  JSON.stringify(mockTeam),
) as TeamMember[];
const INVITATIONS_SNAPSHOT: Invitation[] = JSON.parse(
  JSON.stringify(mockInvitations),
) as Invitation[];

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockTeam.length = 0;
  for (const m of TEAM_SNAPSHOT) {
    mockTeam.push(JSON.parse(JSON.stringify(m)) as TeamMember);
  }
  mockInvitations.length = 0;
  for (const i of INVITATIONS_SNAPSHOT) {
    mockInvitations.push(JSON.parse(JSON.stringify(i)) as Invitation);
  }
});
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/settings/team"]}>
        <Routes>
          <Route path="/settings/team" element={<SettingsTeamPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("SettingsTeamPage", () => {
  it("renders the header + Invite CTA + a row per team member", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { name: /team management/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /invite team member/i }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("Emmanuel Kollie")).toBeInTheDocument();
    });
    expect(screen.getByText("Princess Hayes")).toBeInTheDocument();
  });

  it("disables role change + delete on the OWNER row", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Emmanuel Kollie")).toBeInTheDocument();
    });
    const ownerRow = screen.getByText("Emmanuel Kollie").closest("article");
    if (!ownerRow) throw new Error("expected owner article");
    expect(
      within(ownerRow).getByLabelText(/role for emmanuel kollie/i),
    ).toBeDisabled();
    expect(
      within(ownerRow).getByRole("button", { name: /remove emmanuel kollie/i }),
    ).toBeDisabled();
  });

  it("enables role change + delete on a non-owner row", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("Princess Hayes")).toBeInTheDocument();
    });
    const row = screen.getByText("Princess Hayes").closest("article");
    if (!row) throw new Error("expected row article");
    expect(
      within(row).getByLabelText(/role for princess hayes/i),
    ).not.toBeDisabled();
    expect(
      within(row).getByRole("button", { name: /remove princess hayes/i }),
    ).not.toBeDisabled();
  });

  it("invites a new member: dialog opens, posts, swaps to success card with the URL", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Emmanuel Kollie")).toBeInTheDocument());

    await user.click(
      screen.getByRole("button", { name: /invite team member/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /invite a team member/i,
    });
    await user.type(within(dialog).getByLabelText(/email/i), "new@team.lr");
    await user.selectOptions(
      within(dialog).getByLabelText(/^role$/i),
      "ACCOUNTANT",
    );
    await user.click(within(dialog).getByRole("button", { name: /send invite/i }));

    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: /invitation sent/i }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // The URL field shows a relative `/invite/<token>` (or absolute if jsdom has an origin).
    const urlField = screen.getByLabelText(/invitation url/i) as HTMLInputElement;
    expect(urlField.value).toMatch(/\/invite\/inv-/);
    // Persistence: mockTeam grew + mockInvitations got the matching token.
    expect(mockTeam.some((m) => m.email === "new@team.lr")).toBe(true);
    expect(mockInvitations.length).toBe(INVITATIONS_SNAPSHOT.length + 1);
  });

  it("after the invite success card, the new PENDING row appears in the list on Done", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Emmanuel Kollie")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /invite team member/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/email/i), "newhire@team.lr");
    await user.click(within(dialog).getByRole("button", { name: /send invite/i }));

    await waitFor(
      () => {
        expect(
          screen.getByRole("heading", { name: /invitation sent/i }),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await user.click(screen.getByRole("button", { name: /done/i }));

    await waitFor(() => {
      expect(screen.getByText("newhire@team.lr")).toBeInTheDocument();
    });
    const newRow = screen.getByText("newhire@team.lr").closest("article");
    if (!newRow) throw new Error("expected new row");
    // Status pill renders "Pending" exactly; "Pending invite" + the
    // "Invitation pending" subline are intentional siblings.
    expect(within(newRow).getByText("Pending")).toBeInTheDocument();
  });

  it("rejects an invite for an email already on the team (409 EMAIL_TAKEN)", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Emmanuel Kollie")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /invite team member/i }));
    const dialog = await screen.findByRole("dialog");
    await user.type(
      within(dialog).getByLabelText(/email/i),
      "info@monroviahardware.lr",
    );
    await user.click(
      within(dialog).getByRole("button", { name: /send invite/i }),
    );

    await waitFor(
      () => {
        expect(
          within(dialog).getByText(/already on your team/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // Form is still on step 1 (no success heading).
    expect(
      within(dialog).queryByRole("heading", { name: /invitation sent/i }),
    ).not.toBeInTheDocument();
  });

  it("changes a non-owner role: the row updates + persists", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Princess Hayes")).toBeInTheDocument());

    const row = screen.getByText("Princess Hayes").closest("article");
    if (!row) throw new Error("expected row");
    const select = within(row).getByLabelText(
      /role for princess hayes/i,
    ) as HTMLSelectElement;
    await user.selectOptions(select, "ACCOUNTANT");

    await waitFor(
      () => {
        expect(
          mockTeam.find((m) => m.id === "tm-002")?.role,
        ).toBe("ACCOUNTANT");
      },
      { timeout: 4000 },
    );
  });

  it("removes a non-owner via the destructive confirm dialog", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Princess Hayes")).toBeInTheDocument());

    const row = screen.getByText("Princess Hayes").closest("article");
    if (!row) throw new Error("expected row");
    await user.click(
      within(row).getByRole("button", { name: /remove princess hayes/i }),
    );
    const confirm = await screen.findByRole("dialog", {
      name: /remove team member\?/i,
    });
    await user.click(
      within(confirm).getByRole("button", { name: /yes, remove/i }),
    );

    await waitFor(
      () => {
        expect(screen.queryByText("Princess Hayes")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    expect(mockTeam.find((m) => m.id === "tm-002")).toBeUndefined();
  });

  it("revoke confirm dialog uses the 'Revoke invitation' copy on a PENDING row", async () => {
    // Seed an extra pending row.
    mockTeam.push({
      id: "tm-pending-test",
      name: "",
      email: "pending@team.lr",
      role: "MANAGER",
      status: "PENDING",
    });
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("pending@team.lr")).toBeInTheDocument());

    const row = screen.getByText("pending@team.lr").closest("article");
    if (!row) throw new Error("expected row");
    await user.click(
      within(row).getByRole("button", {
        name: /revoke invitation for pending@team\.lr/i,
      }),
    );
    const confirm = await screen.findByRole("dialog", {
      name: /revoke invitation\?/i,
    });
    expect(
      within(confirm).getByRole("button", { name: /yes, revoke/i }),
    ).toBeInTheDocument();
  });

  it("server refuses LAST_OWNER role change; surfaces the error inline", async () => {
    // Snapshot scenario: only one OWNER on the team (the default).
    // Any client-side guard would prevent this UI flow, so we hit the
    // PATCH endpoint directly via an MSW override.
    const { http } = await import("msw");
    server.use(
      http.patch("/api/v1/settings/team/:id", async () => {
        const { envelopeError } = await import("@/mocks/envelope");
        return envelopeError({
          code: "LAST_OWNER",
          message: "At least one owner must remain on the team",
          status: 400,
        });
      }),
    );
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Princess Hayes")).toBeInTheDocument());

    const row = screen.getByText("Princess Hayes").closest("article");
    if (!row) throw new Error("expected row");
    await user.selectOptions(
      within(row).getByLabelText(/role for princess hayes/i),
      "ACCOUNTANT",
    );

    await waitFor(
      () => {
        expect(
          screen.getByText(/at least one owner must remain on the team/i),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it("Cancel on the remove confirm leaves the row in place", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByText("Princess Hayes")).toBeInTheDocument());

    const row = screen.getByText("Princess Hayes").closest("article");
    if (!row) throw new Error("expected row");
    await user.click(
      within(row).getByRole("button", { name: /remove princess hayes/i }),
    );
    const confirm = await screen.findByRole("dialog", {
      name: /remove team member\?/i,
    });
    await user.click(
      within(confirm).getByRole("button", { name: /^cancel$/i }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("Princess Hayes")).toBeInTheDocument();
  });
});

// ─── Last-owner guard at the handler level ─────────────────────────────────

describe("settings handler — LAST_OWNER guard", () => {
  it("rejects deleting the only OWNER (DELETE /settings/team/:ownerId)", async () => {
    // Only Emmanuel is OWNER; deleting tm-001 with the live handler
    // (no override) should return 400 LAST_OWNER. The UI disables the
    // button, so we hit the API client directly to verify the guard.
    const { apiClient } = await import("@/lib/api-client");
    let caught: unknown;
    try {
      await apiClient.delete("/settings/team/tm-001");
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeDefined();
    const e = caught as { code?: string; status?: number };
    expect(e.code).toBe("LAST_OWNER");
    expect(e.status).toBe(400);
    // mockTeam was not mutated.
    expect(mockTeam.some((m) => m.id === "tm-001")).toBe(true);
  });

  it("rejects role-changing the only OWNER off OWNER", async () => {
    const { apiClient } = await import("@/lib/api-client");
    let caught: unknown;
    try {
      await apiClient.patch("/settings/team/tm-001", { role: "MANAGER" });
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeDefined();
    const e = caught as { code?: string; status?: number };
    expect(e.code).toBe("LAST_OWNER");
    expect(e.status).toBe(400);
    expect(mockTeam.find((m) => m.id === "tm-001")?.role).toBe("OWNER");
  });
});
