/**
 * AddPayoutMethodDialog unit tests — covers chooser → MoMo flow,
 * validation, and submit payload shape.
 */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AddPayoutMethodDialog } from "./add-payout-method-dialog";

interface HarnessProps {
  hasExistingMethods?: boolean;
  errorMessage?: string;
  onSubmit?: (payload: unknown) => void;
}

function Harness({
  hasExistingMethods = false,
  errorMessage,
  onSubmit = vi.fn(),
}: HarnessProps) {
  const [open, setOpen] = useState(true);
  return (
    <AddPayoutMethodDialog
      open={open}
      onOpenChange={setOpen}
      hasExistingMethods={hasExistingMethods}
      isPending={false}
      errorMessage={errorMessage}
      onSubmit={onSubmit}
    />
  );
}

describe("AddPayoutMethodDialog — chooser step", () => {
  it("renders both method tiles, both enabled", () => {
    render(<Harness />);
    expect(
      screen.getByRole("button", { name: /mobile money/i }),
    ).toBeEnabled();
    expect(
      screen.getByRole("button", { name: /bank transfer/i }),
    ).toBeEnabled();
  });

  it("clicking Bank Transfer advances to its form", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /bank transfer/i }));
    expect(
      screen.getByRole("dialog", { name: /bank transfer/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^bank$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/account number/i)).toBeInTheDocument();
  });

  it("Bank Transfer form: submits the right payload + auto-derives label", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} hasExistingMethods={true} />);
    await user.click(screen.getByRole("button", { name: /bank transfer/i }));
    await user.selectOptions(screen.getByLabelText(/^bank$/i), "Ecobank Liberia");
    await user.type(screen.getByLabelText(/account number/i), "0123456789");
    await user.type(
      screen.getByLabelText(/account holder name/i),
      "Sarah Johnson",
    );
    await user.click(screen.getByRole("button", { name: /save/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      type: "BANK_TRANSFER",
      label: "Ecobank Liberia ····6789",
      bankName: "Ecobank Liberia",
      accountNumber: "0123456789",
      accountHolderName: "Sarah Johnson",
      isDefault: false,
    });
  });

  it("Cancel from the chooser closes the dialog", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /^cancel$/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("clicking Mobile Money advances to the form", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /mobile money/i }));
    expect(
      screen.getByRole("dialog", { name: /mobile money/i }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/provider/i)).toBeInTheDocument();
  });
});

describe("AddPayoutMethodDialog — MoMo form", () => {
  async function openForm(hasExistingMethods = false) {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <Harness onSubmit={onSubmit} hasExistingMethods={hasExistingMethods} />,
    );
    await user.click(screen.getByRole("button", { name: /mobile money/i }));
    return { user, onSubmit };
  }

  it("disables Save until provider, phone, and holder are valid", async () => {
    const { user } = await openForm();
    const save = screen.getByRole("button", { name: /save/i });
    expect(save).toBeDisabled();

    await user.selectOptions(screen.getByLabelText(/provider/i), "MTN Liberia");
    await user.type(screen.getByLabelText(/phone number/i), "770001234");
    await user.type(screen.getByLabelText(/account holder name/i), "Sarah");

    expect(save).not.toBeDisabled();
  });

  it("rejects phone numbers shorter than 9 digits with an inline message", async () => {
    const { user } = await openForm();
    const save = screen.getByRole("button", { name: /save/i });
    await user.selectOptions(screen.getByLabelText(/provider/i), "MTN Liberia");
    await user.type(screen.getByLabelText(/phone number/i), "12345");
    await user.type(screen.getByLabelText(/account holder name/i), "Sarah");
    expect(save).toBeDisabled();
    expect(
      screen.getByText(/9-digit liberian mobile number/i),
    ).toBeInTheDocument();
  });

  it("submits the right payload + auto-derives the label", async () => {
    const { user, onSubmit } = await openForm(true);
    await user.selectOptions(screen.getByLabelText(/provider/i), "MTN Liberia");
    await user.type(screen.getByLabelText(/phone number/i), "770001234");
    await user.type(
      screen.getByLabelText(/account holder name/i),
      "Sarah Johnson",
    );
    await user.click(screen.getByRole("button", { name: /save/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({
      type: "MOBILE_MONEY",
      label: "MTN Liberia ····1234",
      provider: "MTN Liberia",
      phoneNumber: "+231770001234",
      accountHolderName: "Sarah Johnson",
      isDefault: false, // hasExistingMethods=true → unchecked by default
    });
  });

  it("first method is default by default + checkbox is locked", async () => {
    await openForm(false);
    const checkbox = screen.getByRole("checkbox") as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    expect(checkbox).toBeDisabled();
  });

  it("subsequent methods can opt-in to default via the checkbox", async () => {
    const { user, onSubmit } = await openForm(true);
    await user.selectOptions(screen.getByLabelText(/provider/i), "MTN Liberia");
    await user.type(screen.getByLabelText(/phone number/i), "770001234");
    await user.type(
      screen.getByLabelText(/account holder name/i),
      "Sarah Johnson",
    );
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /save/i }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ isDefault: true }),
    );
  });

  it("Back button returns to the chooser", async () => {
    const { user } = await openForm();
    await user.click(screen.getByRole("button", { name: /back to method type/i }));
    // Chooser visible again — Mobile Money tile is the active button.
    expect(
      screen.getByRole("button", { name: /mobile money/i }),
    ).toBeInTheDocument();
  });

  it("surfaces a server error message when one is passed", async () => {
    render(<Harness errorMessage="Server said no." />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /mobile money/i }));
    expect(screen.getByRole("alert")).toHaveTextContent("Server said no.");
  });
});
