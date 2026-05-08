import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TransactionHistoryTable } from "./transaction-history-table";
import { mockTransactions } from "@/mocks/data";

const EMPTY = {
  emptyTitle: "No transactions yet",
  emptyDescription: "Earnings and withdrawals will appear here.",
};

describe("TransactionHistoryTable", () => {
  it("renders the empty state when no transactions are passed", () => {
    render(<TransactionHistoryTable transactions={[]} {...EMPTY} />);
    expect(screen.getByText(/no transactions yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders one row per transaction with the description text", () => {
    render(
      <TransactionHistoryTable transactions={mockTransactions} {...EMPTY} />,
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
    for (const tx of mockTransactions) {
      expect(screen.getByText(tx.description)).toBeInTheDocument();
    }
  });

  it("prefixes credits with + and renders debits with the locale's native sign", () => {
    render(
      <TransactionHistoryTable transactions={mockTransactions} {...EMPTY} />,
    );
    // tx-001 = +$48.00 (credit) — leading +
    expect(screen.getByText("+$48.00")).toBeInTheDocument();
    // tx-002 = -$500.00 (withdrawal)
    expect(screen.getByText("-$500.00")).toBeInTheDocument();
  });

  it("colours credits green and debits red", () => {
    render(
      <TransactionHistoryTable transactions={mockTransactions} {...EMPTY} />,
    );
    expect(screen.getByText("+$48.00").className).toContain("#1f7a3a");
    expect(screen.getByText("-$500.00").className).toContain("#a31818");
  });

  it("renders the running balance in the right column", () => {
    render(
      <TransactionHistoryTable transactions={[mockTransactions[0]]} {...EMPTY} />,
    );
    // mockTransactions[0].runningBalance = 128050 → $1,280.50
    expect(screen.getByText("$1,280.50")).toBeInTheDocument();
  });
});
