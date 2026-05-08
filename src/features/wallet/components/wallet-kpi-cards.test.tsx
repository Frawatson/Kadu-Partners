import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { WalletKpiCards } from "./wallet-kpi-cards";

function renderCards(country?: string) {
  return render(
    <MemoryRouter>
      <WalletKpiCards
        availableBalance={128050}
        pendingBalance={53234}
        totalEarned={3484278}
        currency="USD"
        country={country}
      />
    </MemoryRouter>,
  );
}

describe("WalletKpiCards", () => {
  it("renders three labelled cards with USD-formatted amounts", () => {
    renderCards();
    expect(screen.getByText(/available balance/i)).toBeInTheDocument();
    expect(screen.getByText(/pending balance/i)).toBeInTheDocument();
    expect(screen.getByText(/total earned/i)).toBeInTheDocument();

    expect(screen.getByText("$1,280.50")).toBeInTheDocument();
    expect(screen.getByText("$532.34")).toBeInTheDocument();
    expect(screen.getByText("$34,842.78")).toBeInTheDocument();
  });

  it("links 'Withdraw Now' to the withdraw page with the available amount pre-encoded", () => {
    renderCards();
    const link = screen.getByRole("link", { name: /withdraw now/i });
    expect(link).toHaveAttribute("href", "/wallet/withdraw?amount=128050");
  });
});
