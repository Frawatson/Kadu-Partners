import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SetupBanner } from "./setup-banner";
import type { SetupItem } from "@/mocks/handlers/dashboard";

const ITEMS: SetupItem[] = [
  { key: "profile", label: "Profile", done: true },
  { key: "hours", label: "Hours", done: true },
  { key: "photos", label: "Photos", done: false },
  { key: "catalog", label: "Catalog Item", done: false },
];

describe("SetupBanner", () => {
  it("renders heading + percent + checklist + CTA", () => {
    render(
      <SetupBanner
        percentComplete={50}
        items={ITEMS}
        onCompleteSetup={() => {}}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Complete your shop setup" }),
    ).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    // aria-label on each <li> drives the accessible name; verify presence
    // for every supplied item.
    for (const item of ITEMS) {
      expect(
        screen.getByRole("listitem", {
          name: `${item.label}: ${item.done ? "Completed" : "Not started"}`,
        }),
      ).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Complete Setup" }),
    ).toBeInTheDocument();
  });

  it("returns null when percentComplete >= 100", () => {
    const { container } = render(
      <SetupBanner
        percentComplete={100}
        items={ITEMS}
        onCompleteSetup={() => {}}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("clamps out-of-range percent values into [0, 100] for the progress bar", () => {
    render(
      <SetupBanner
        percentComplete={-25}
        items={ITEMS}
        onCompleteSetup={() => {}}
      />,
    );
    const progress = screen.getByRole("progressbar");
    expect(progress).toHaveAttribute("aria-valuenow", "0");
  });

  it("fires onCompleteSetup when the CTA is clicked", async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(
      <SetupBanner percentComplete={20} items={ITEMS} onCompleteSetup={handle} />,
    );
    await user.click(screen.getByRole("button", { name: "Complete Setup" }));
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it("annotates done vs not-started items via aria-label on each <li>", () => {
    render(
      <SetupBanner
        percentComplete={50}
        items={ITEMS}
        onCompleteSetup={() => {}}
      />,
    );
    expect(
      screen.getByRole("listitem", { name: "Profile: Completed" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("listitem", { name: "Photos: Not started" }),
    ).toBeInTheDocument();
  });
});
