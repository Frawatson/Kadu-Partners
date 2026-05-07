import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PageErrorBoundary } from "./page-error-boundary";

function Thrower({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error("kaboom");
  return <div>safe</div>;
}

describe("PageErrorBoundary", () => {
  // React logs caught errors to the console; silence those so the test
  // output stays readable.
  beforeAll(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  it("renders children when no error is thrown", () => {
    render(
      <PageErrorBoundary>
        <Thrower shouldThrow={false} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("safe")).toBeInTheDocument();
  });

  it("renders the fallback UI when a child throws", () => {
    render(
      <PageErrorBoundary>
        <Thrower shouldThrow={true} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("kaboom")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  it("resets when the pathname prop changes (audit H5)", () => {
    const { rerender } = render(
      <PageErrorBoundary pathname="/orders">
        <Thrower shouldThrow={true} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();

    // Navigation: pathname changes AND the next page's children no longer throw.
    rerender(
      <PageErrorBoundary pathname="/dashboard">
        <Thrower shouldThrow={false} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("safe")).toBeInTheDocument();
    expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
  });

  it("does NOT reset when only children change (no pathname change)", () => {
    const { rerender } = render(
      <PageErrorBoundary pathname="/orders">
        <Thrower shouldThrow={true} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();

    // Re-render the same pathname with non-throwing children — error stays
    // until the user clicks "Try again". Tests that the auto-reset is
    // gated on a route change, not arbitrary re-renders.
    rerender(
      <PageErrorBoundary pathname="/orders">
        <Thrower shouldThrow={false} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
  });

  it("'Try again' clears the error when clicked", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <PageErrorBoundary>
        <Thrower shouldThrow={true} />
      </PageErrorBoundary>,
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();

    // Swap the children so the next render won't re-throw, then click retry.
    rerender(
      <PageErrorBoundary>
        <Thrower shouldThrow={false} />
      </PageErrorBoundary>,
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByText("safe")).toBeInTheDocument();
  });
});
