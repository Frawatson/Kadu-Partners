import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { WalletToolbar } from "./wallet-toolbar";

function renderToolbar(overrides: Partial<React.ComponentProps<typeof WalletToolbar>> = {}) {
  const defaults = {
    search: "",
    onSearchChange: vi.fn(),
    filter: "all" as const,
    onFilterChange: vi.fn(),
    from: "",
    to: "",
    onDateRangeChange: vi.fn(),
  };
  return render(<WalletToolbar {...defaults} {...overrides} />);
}

describe("WalletToolbar", () => {
  it("renders the search input + filter dropdown + date-range trigger", () => {
    renderToolbar();
    expect(screen.getByLabelText(/search transactions/i)).toBeInTheDocument();
    expect(
      screen.getByLabelText(/transaction type filter/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /date range/i }),
    ).toBeInTheDocument();
  });

  it("invokes onSearchChange as the user types", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    renderToolbar({ onSearchChange });
    await user.type(screen.getByLabelText(/search transactions/i), "X");
    expect(onSearchChange).toHaveBeenCalledWith("X");
  });

  it("invokes onFilterChange when the dropdown changes", async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    renderToolbar({ onFilterChange });
    await user.selectOptions(
      screen.getByLabelText(/transaction type filter/i),
      "credit",
    );
    expect(onFilterChange).toHaveBeenCalledWith("credit");
  });
});
