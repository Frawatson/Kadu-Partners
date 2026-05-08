import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WalletToolbar } from "./wallet-toolbar";

describe("WalletToolbar", () => {
  it("renders the search input + filter dropdown + disabled date-range placeholder", () => {
    render(
      <WalletToolbar
        search=""
        onSearchChange={vi.fn()}
        filter="all"
        onFilterChange={vi.fn()}
      />,
    );
    expect(screen.getByLabelText(/search transactions/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/transaction type filter/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /date range/i }),
    ).toBeDisabled();
  });

  it("invokes onSearchChange as the user types", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    render(
      <WalletToolbar
        search=""
        onSearchChange={onSearchChange}
        filter="all"
        onFilterChange={vi.fn()}
      />,
    );
    await user.type(screen.getByLabelText(/search transactions/i), "X");
    expect(onSearchChange).toHaveBeenCalledWith("X");
  });

  it("invokes onFilterChange when the dropdown changes", async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(
      <WalletToolbar
        search=""
        onSearchChange={vi.fn()}
        filter="all"
        onFilterChange={onFilterChange}
      />,
    );
    await user.selectOptions(
      screen.getByLabelText(/transaction type filter/i),
      "credit",
    );
    expect(onFilterChange).toHaveBeenCalledWith("credit");
  });
});
