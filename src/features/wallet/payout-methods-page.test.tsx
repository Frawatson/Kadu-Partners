/**
 * PayoutMethodsPage integration — exercises the page with the real
 * MSW wallet handlers + a real QueryClient.
 *
 * Snapshot/restore mockPayoutMethods between tests because the
 * handlers mutate it.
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
import { PayoutMethodsPage } from "./payout-methods-page";
import { walletHandlers } from "@/mocks/handlers/wallet";
import { mockPayoutMethods } from "@/mocks/data";
import type { PayoutMethod } from "@/types/wallet";

const server = setupServer(...walletHandlers);

const SNAPSHOT: PayoutMethod[] = JSON.parse(
  JSON.stringify(mockPayoutMethods),
) as PayoutMethod[];

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
beforeEach(() => {
  mockPayoutMethods.length = 0;
  for (const m of SNAPSHOT) {
    mockPayoutMethods.push(JSON.parse(JSON.stringify(m)) as PayoutMethod);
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
      <MemoryRouter initialEntries={["/wallet/payout-methods"]}>
        <Routes>
          <Route
            path="/wallet/payout-methods"
            element={<PayoutMethodsPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("PayoutMethodsPage", () => {
  it("renders the header + Back-to-Wallet link + Add CTA", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /payout methods/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to wallet/i })).toHaveAttribute(
      "href",
      "/wallet",
    );
    expect(
      screen.getByRole("button", { name: /add payout method/i }),
    ).toBeInTheDocument();
  });

  it("loads + renders one card per saved method", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("MTN Liberia")).toBeInTheDocument();
    });
  });

  it("shows the Default pill on the default method (no Set-as-default button)", async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText("MTN Liberia")).toBeInTheDocument();
    });
    expect(screen.getByText(/^default$/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /set as default/i }),
    ).not.toBeInTheDocument();
  });

  it("clicking + Add Payout Method opens the chooser dialog", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(
      screen.getByRole("button", { name: /add payout method/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("dialog", { name: /add payout method/i }),
      ).toBeInTheDocument();
    });
  });

  it("submitting the MoMo form adds a new method to the list", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("MTN Liberia")).toBeInTheDocument(),
    );

    await user.click(
      screen.getByRole("button", { name: /add payout method/i }),
    );
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: /mobile money/i }));
    await user.selectOptions(
      within(dialog).getByLabelText(/provider/i),
      "Orange Liberia",
    );
    await user.type(
      within(dialog).getByLabelText(/phone number/i),
      "770005555",
    );
    await user.type(
      within(dialog).getByLabelText(/account holder name/i),
      "Test Person",
    );
    await user.click(within(dialog).getByRole("button", { name: /^save$/i }));

    await waitFor(
      () => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    await waitFor(
      () => {
        expect(screen.getByText("Orange Liberia")).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it("clicking the trash opens the destructive delete confirmation", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("MTN Liberia")).toBeInTheDocument(),
    );
    await user.click(
      screen.getByRole("button", { name: /delete mtn liberia/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /delete this payout method\?/i,
    });
    expect(
      within(dialog).getByRole("button", { name: /yes, delete/i }).className,
    ).toContain("bg-kadu-danger");
  });

  it("server refuses to delete the default while another method exists; surfaces the error", async () => {
    // Add a second method first so we have a non-default to keep.
    mockPayoutMethods.push({
      type: "MOBILE_MONEY",
      id: "pm-test",
      label: "Test second",
      provider: "Orange Liberia",
      phoneNumber: "+231770005555",
      isDefault: false,
    });
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("MTN Liberia")).toBeInTheDocument(),
    );

    await user.click(
      screen.getByRole("button", { name: /delete mtn liberia/i }),
    );
    const dialog = await screen.findByRole("dialog", {
      name: /delete this payout method\?/i,
    });
    await user.click(
      within(dialog).getByRole("button", { name: /yes, delete/i }),
    );

    // Server replies 409; page surfaces the message.
    await waitFor(
      () => {
        expect(
          screen.getByText(
            /set another method as default before deleting this one/i,
          ),
        ).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // The default method is still on the page.
    expect(screen.getByText("MTN Liberia")).toBeInTheDocument();
  });

  it("Set as default flips the default pill to the clicked method", async () => {
    mockPayoutMethods.push({
      type: "MOBILE_MONEY",
      id: "pm-test",
      label: "Test second",
      provider: "Orange Liberia",
      phoneNumber: "+231770005555",
      isDefault: false,
    });
    const user = userEvent.setup();
    renderPage();
    await waitFor(() =>
      expect(screen.getByText("Orange Liberia")).toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: /set as default/i }));

    await waitFor(
      () => {
        // The new default (Orange) now has the Default pill; the old
        // default (MTN) shows a Set-as-default button.
        const orangeRow = screen.getByText("Orange Liberia").closest("article");
        if (!orangeRow) throw new Error("expected article wrapper");
        expect(within(orangeRow).getByText(/^default$/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    // The previous default (MTN) loses its pill and gains a "Set as default".
    const mtnRow = screen.getByText("MTN Liberia").closest("article");
    if (!mtnRow) throw new Error("expected article wrapper");
    expect(
      within(mtnRow).getByRole("button", { name: /set as default/i }),
    ).toBeInTheDocument();
  });

  it("renders the empty state + Add-first CTA when no methods exist", async () => {
    mockPayoutMethods.length = 0;
    renderPage();
    await waitFor(() =>
      expect(screen.getByText(/no payout methods yet/i)).toBeInTheDocument(),
    );
    expect(
      screen.getByRole("button", { name: /add your first method/i }),
    ).toBeInTheDocument();
  });
});
