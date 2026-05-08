import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./empty-state";

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(
      <EmptyState
        title="No Orders!"
        description="Stay tuned for updates on revenue trends."
      />,
    );
    expect(screen.getByText("No Orders!")).toBeInTheDocument();
    expect(
      screen.getByText("Stay tuned for updates on revenue trends."),
    ).toBeInTheDocument();
  });

  it("uses role=status so screen readers announce the empty state", () => {
    render(<EmptyState title="No data" description="Nothing to show yet." />);
    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders a custom icon when provided", () => {
    render(
      <EmptyState
        title="Empty"
        description="Empty"
        icon={<svg data-testid="custom-icon" />}
      />,
    );
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });
});
