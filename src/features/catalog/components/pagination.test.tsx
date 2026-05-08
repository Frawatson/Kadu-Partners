import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Pagination } from "./pagination";

describe("Pagination", () => {
  it("renders 'Showing N of N' when total fits within one page", () => {
    render(
      <Pagination total={6} page={1} pageSize={20} onPageChange={vi.fn()} />,
    );
    expect(screen.getByText(/Showing 6 of 6 entries/i)).toBeInTheDocument();
    // No nav element when there's only one page.
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it("uses the singular 'entry' when total is 1", () => {
    render(
      <Pagination total={1} page={1} pageSize={20} onPageChange={vi.fn()} />,
    );
    expect(screen.getByText(/Showing 1 of 1 entry/i)).toBeInTheDocument();
  });

  it("renders Showing M-N of T when total spans multiple pages", () => {
    render(
      <Pagination total={237} page={2} pageSize={20} onPageChange={vi.fn()} />,
    );
    expect(
      screen.getByText(/Showing 21-40 of 237 entries/i),
    ).toBeInTheDocument();
  });

  it("clamps endIdx to total on the last page", () => {
    render(
      <Pagination total={45} page={3} pageSize={20} onPageChange={vi.fn()} />,
    );
    expect(screen.getByText(/Showing 41-45 of 45 entries/i)).toBeInTheDocument();
  });

  it("disables Prev on page 1 and Next on the last page", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <Pagination total={60} page={1} pageSize={20} onPageChange={onChange} />,
    );
    expect(screen.getByRole("button", { name: /previous page/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next page/i })).not.toBeDisabled();

    rerender(
      <Pagination total={60} page={3} pageSize={20} onPageChange={onChange} />,
    );
    expect(
      screen.getByRole("button", { name: /previous page/i }),
    ).not.toBeDisabled();
    expect(screen.getByRole("button", { name: /next page/i })).toBeDisabled();
  });

  it("invokes onPageChange when a page button is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Pagination total={100} page={1} pageSize={20} onPageChange={onChange} />,
    );
    await user.click(screen.getByRole("button", { name: /page 3/i }));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it("inserts an ellipsis when there are many pages", () => {
    render(
      <Pagination total={300} page={5} pageSize={20} onPageChange={vi.fn()} />,
    );
    // When current=5, totalPages=15, expect "1 … 4 5 6 … 15".
    // Use exact-string matchers — `/page 1/i` would also match "page 15".
    expect(screen.getByRole("button", { name: "Page 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 5" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Page 15" })).toBeInTheDocument();
    expect(screen.getAllByText("…").length).toBeGreaterThanOrEqual(1);
  });

  it("marks the current page with aria-current=page", () => {
    render(
      <Pagination total={60} page={2} pageSize={20} onPageChange={vi.fn()} />,
    );
    expect(screen.getByRole("button", { name: /page 2/i })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("button", { name: /page 1/i })).not.toHaveAttribute(
      "aria-current",
    );
  });
});
