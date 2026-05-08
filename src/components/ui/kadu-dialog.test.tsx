/**
 * KaduDialog / KaduConfirmDialog smoke tests.
 *
 * Radix supplies focus-trap, scroll-lock, and Escape handling — those
 * have their own test suite, so we focus on:
 *  - The wrapper renders + portals correctly
 *  - aria-labelledby / describedby are wired (label = title; description = description)
 *  - The confirm/cancel callbacks fire from the right buttons
 *  - The destructive variant applies the danger color
 *  - Pending state disables both buttons and shows the spinner copy
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  KaduConfirmDialog,
  KaduDialog,
  KaduDialogContent,
  KaduDialogHeader,
  KaduDialogTitle,
  KaduDialogDescription,
} from "./kadu-dialog";

// Radix mounts portals on document.body. setup.ts's afterEach calls
// React Testing Library's cleanup(), which unmounts everything we
// rendered — including the portaled content.

function ControlledKaduDialog({
  initialOpen = true,
}: {
  initialOpen?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <KaduDialog open={open} onOpenChange={setOpen}>
      <KaduDialogContent>
        <KaduDialogHeader>
          <KaduDialogTitle>Test title</KaduDialogTitle>
          <KaduDialogDescription>Test description</KaduDialogDescription>
        </KaduDialogHeader>
        <p>Body content</p>
      </KaduDialogContent>
    </KaduDialog>
  );
}

describe("KaduDialog", () => {
  it("renders the title and description and exposes them via aria attributes", () => {
    render(<ControlledKaduDialog />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    // The title is the dialog's accessible name.
    expect(dialog).toHaveAccessibleName("Test title");
    // The description is the accessible description.
    expect(dialog).toHaveAccessibleDescription("Test description");
    // Body content renders.
    expect(screen.getByText("Body content")).toBeInTheDocument();
  });

  it("renders a Close (X) button by default and dismisses on click", async () => {
    const user = userEvent.setup();
    render(<ControlledKaduDialog />);
    const close = screen.getByRole("button", { name: /close/i });
    await user.click(close);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not render when open=false", () => {
    render(<ControlledKaduDialog initialOpen={false} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("KaduConfirmDialog", () => {
  function ControlledConfirm({
    onConfirm = vi.fn(),
    isPending = false,
    variant = "default" as "default" | "destructive",
  }) {
    const [open, setOpen] = useState(true);
    return (
      <KaduConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="Are you sure?"
        description="This is irreversible."
        confirmLabel="Yes"
        cancelLabel="No"
        variant={variant}
        isPending={isPending}
        onConfirm={onConfirm}
      />
    );
  }

  it("renders title + description + both buttons", () => {
    render(<ControlledConfirm />);
    expect(
      screen.getByRole("dialog", { name: /are you sure\?/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/this is irreversible/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Yes" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "No" })).toBeInTheDocument();
  });

  it("fires onConfirm when the confirm button is clicked", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<ControlledConfirm onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Yes" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("closes the dialog when Cancel is clicked", async () => {
    const user = userEvent.setup();
    render(<ControlledConfirm />);
    await user.click(screen.getByRole("button", { name: "No" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("disables both buttons + shows spinner copy while pending", () => {
    render(<ControlledConfirm isPending />);
    const cancel = screen.getByRole("button", { name: "No" });
    const confirm = screen.getByRole("button", { name: /working/i });
    expect(cancel).toBeDisabled();
    expect(confirm).toBeDisabled();
  });

  it("applies the danger color for the destructive variant", () => {
    render(<ControlledConfirm variant="destructive" />);
    const confirm = screen.getByRole("button", { name: "Yes" });
    expect(confirm.className).toContain("bg-kadu-danger");
  });
});
