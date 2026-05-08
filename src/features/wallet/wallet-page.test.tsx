/**
 * Wallet page integration — exercises the page with the real MSW
 * handlers + a real QueryClient. Drives state via the DOM.
 */

import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import { setupServer } from "msw/node";
import { WalletPage } from "./wallet-page";
import { walletHandlers } from "@/mocks/handlers/wallet";
import { mockTransactions, mockWallet } from "@/mocks/data";

const server = setupServer(...walletHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderPage(initialEntries: string[] = ["/wallet"]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/wallet" element={<WalletPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("WalletPage", () => {
  it("renders title, subtitle, and both header CTAs as functional links", async () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: /wallet/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/manage your payouts and monitor/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /payout methods/i }),
    ).toHaveAttribute("href", "/wallet/payout-methods");
    expect(
      screen.getByRole("link", { name: /request withdrawal/i }),
    ).toHaveAttribute("href", "/wallet/withdraw");
  });

  it("loads the summary and renders the three KPI amounts", async () => {
    renderPage();
    // mockWallet: 128050 / 24500 / 1245000.
    // $1,280.50 also appears as tx-001's running balance, so use
    // getAllByText for the available card.
    await waitFor(() => {
      expect(screen.getAllByText("$1,280.50").length).toBeGreaterThan(0);
    });
    expect(screen.getByText("$245.00")).toBeInTheDocument();
    expect(screen.getByText("$12,450.00")).toBeInTheDocument();
  });

  it("loads transactions and renders one row per item", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    for (const tx of mockTransactions) {
      expect(screen.getByText(tx.description)).toBeInTheDocument();
    }
  });

  it("filters by Credit via the toolbar dropdown", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    await user.selectOptions(
      screen.getByLabelText(/transaction type filter/i),
      "credit",
    );

    await waitFor(() => {
      const credits = mockTransactions.filter((t) => t.type === "EARNING");
      for (const tx of credits) {
        expect(screen.getByText(tx.description)).toBeInTheDocument();
      }
    });
    // The withdrawal row (debit) should be gone.
    const debit = mockTransactions.find((t) => t.type === "WITHDRAWAL");
    if (debit) {
      expect(screen.queryByText(debit.description)).not.toBeInTheDocument();
    }
  });

  it("typing a search query filters via the server", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    await user.type(
      screen.getByLabelText(/search transactions/i),
      "MoMo",
    );

    await waitFor(() => {
      // Only the withdrawal row mentions "MoMo".
      const withdrawal = mockTransactions.find(
        (t) => t.description.toLowerCase().includes("momo"),
      );
      if (withdrawal) {
        expect(screen.getByText(withdrawal.description)).toBeInTheDocument();
      }
      const noMatch = mockTransactions.find(
        (t) => !t.description.toLowerCase().includes("momo"),
      );
      if (noMatch) {
        expect(screen.queryByText(noMatch.description)).not.toBeInTheDocument();
      }
    });
  });

  it("respects ?type= and ?q= URL params on initial load", async () => {
    renderPage(["/wallet?type=credit&q=Order"]);
    await waitFor(() => {
      expect(
        (screen.getByLabelText(/transaction type filter/i) as HTMLSelectElement).value,
      ).toBe("credit");
    });
    expect(
      (screen.getByLabelText(/search transactions/i) as HTMLInputElement).value,
    ).toBe("Order");
  });

  it("renders the friendly empty state when search returns nothing", async () => {
    const user = userEvent.setup();
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    await user.type(
      screen.getByLabelText(/search transactions/i),
      "no-such-tx-zzz",
    );
    await waitFor(() => {
      expect(screen.getByText(/no matching transactions/i)).toBeInTheDocument();
    });
  });

  it("renders the pagination footer summarizing total count", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole("table")).toBeInTheDocument());
    expect(
      screen.getByText(
        new RegExp(`Showing ${mockTransactions.length} of ${mockTransactions.length} entries`, "i"),
      ),
    ).toBeInTheDocument();
  });

  it("uses the wallet response's currency for amount formatting", async () => {
    renderPage();
    await waitFor(() => {
      // mockWallet.currency === "USD" → expect $ glyph.
      const expected = `$${(mockWallet.availableBalance / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      // Available balance also appears as tx-001's running balance.
      expect(screen.getAllByText(expected).length).toBeGreaterThan(0);
    });
  });
});
