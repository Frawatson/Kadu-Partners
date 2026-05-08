import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PayoutMethodCard, maskPhone } from "./payout-method-card";
import type { MobileMoneyMethod, BankTransferMethod } from "@/types/wallet";

const MOMO: MobileMoneyMethod = {
  type: "MOBILE_MONEY",
  id: "pm-mobile",
  label: "MTN MoMo",
  provider: "MTN Liberia",
  phoneNumber: "+231770001234",
  isDefault: false,
};

const DEFAULT_MOMO: MobileMoneyMethod = { ...MOMO, isDefault: true };

const BANK: BankTransferMethod = {
  type: "BANK_TRANSFER",
  id: "pm-bank",
  label: "EcoBank",
  bankName: "EcoBank",
  accountNumber: "****7890",
  accountHolderName: "Sarah Johnson",
  isDefault: false,
};

describe("PayoutMethodCard", () => {
  it("renders MoMo provider as title and masked last-4 in subtitle", () => {
    render(
      <PayoutMethodCard method={MOMO} onDelete={vi.fn()} />,
    );
    expect(screen.getByText("MTN Liberia")).toBeInTheDocument();
    expect(
      screen.getByText(/Mobile Money · ···· 1234/i),
    ).toBeInTheDocument();
  });

  it("renders bank name + masked account number for BANK_TRANSFER", () => {
    render(<PayoutMethodCard method={BANK} onDelete={vi.fn()} />);
    expect(screen.getByText("EcoBank")).toBeInTheDocument();
    expect(
      screen.getByText(/Bank account · \*\*\*\*7890/i),
    ).toBeInTheDocument();
  });

  it("shows the Default pill on the default method (no Set-as-default button)", () => {
    render(
      <PayoutMethodCard method={DEFAULT_MOMO} onDelete={vi.fn()} />,
    );
    expect(screen.getByText(/^default$/i)).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /set as default/i }),
    ).not.toBeInTheDocument();
  });

  it("invokes onSetDefault when the Set-as-default button is clicked", async () => {
    const user = userEvent.setup();
    const onSetDefault = vi.fn();
    render(
      <PayoutMethodCard
        method={MOMO}
        onSetDefault={onSetDefault}
        onDelete={vi.fn()}
      />,
    );
    await user.click(screen.getByRole("button", { name: /set as default/i }));
    expect(onSetDefault).toHaveBeenCalledTimes(1);
  });

  it("invokes onDelete when the trash button is clicked", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<PayoutMethodCard method={MOMO} onDelete={onDelete} />);
    await user.click(
      screen.getByRole("button", { name: /delete mtn liberia/i }),
    );
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("disables the action buttons while pending", () => {
    render(
      <PayoutMethodCard
        method={MOMO}
        isPending
        onSetDefault={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", { name: /set as default/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /delete mtn liberia/i }),
    ).toBeDisabled();
  });
});

describe("maskPhone", () => {
  it("returns the last 4 digits prefixed with dots", () => {
    expect(maskPhone("+231770001234")).toBe("···· 1234");
  });
  it("strips non-digits before masking", () => {
    expect(maskPhone("(231) 770-001-234")).toBe("···· 1234");
  });
  it("handles short numbers gracefully", () => {
    expect(maskPhone("12")).toBe("···· 12");
  });
});
