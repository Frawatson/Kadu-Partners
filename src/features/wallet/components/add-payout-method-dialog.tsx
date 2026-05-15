/**
 * Add Payout Method dialog — Figma 1394:11538 (chooser) + 1394:11957
 * (Mobile Money form).
 *
 * Three-step modal:
 *   step 1 — Method-type chooser. "Mobile Money" + "Bank Transfer"
 *            tiles, both active.
 *   step 2 — Mobile Money form: provider · phone (locked +231 prefix)
 *            · account-holder name · "Set as default" checkbox.
 *   step 3 — Bank Transfer form: bank name · account number ·
 *            account-holder name · "Set as default" checkbox.
 *
 * The dialog owns local form state. It calls `onSubmit` with the
 * shape the parent posts to /wallet/payout-methods.
 */

import { ArrowLeft, Building2, Loader2, Smartphone } from "lucide-react";
import { useState } from "react";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { cn } from "@/lib/utils";

/** Hardcoded for v1 — designer-question flagged in phase-7-wallet.md. */
const MOBILE_MONEY_PROVIDERS: readonly string[] = [
  "MTN Liberia",
  "Orange Liberia",
  "Lonestar Cell MTN",
];

/** Hardcoded for v1 — designer-question flagged in phase-7-wallet.md. */
const LIBERIAN_BANKS: readonly string[] = [
  "Ecobank Liberia",
  "International Bank Liberia",
  "United Bank for Africa (Liberia)",
  "Liberia Bank for Development & Investment (LBDI)",
  "Guaranty Trust Bank (Liberia)",
  "First International Bank",
];

const PHONE_PREFIX = "+231";

export interface CreateMobileMoneyPayload {
  type: "MOBILE_MONEY";
  /** Auto-derived from provider + last 4 digits. */
  label: string;
  provider: string;
  phoneNumber: string;
  accountHolderName: string;
  isDefault: boolean;
}

export interface CreateBankTransferPayload {
  type: "BANK_TRANSFER";
  /** Auto-derived from bank + last 4 digits of the account number. */
  label: string;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
  isDefault: boolean;
}

export type CreatePayoutMethodPayload =
  | CreateMobileMoneyPayload
  | CreateBankTransferPayload;

interface AddPayoutMethodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Whether the partner already has at least one method. Drives the
   *  default-checkbox initial value (first method must be default). */
  hasExistingMethods: boolean;
  isPending: boolean;
  errorMessage?: string;
  onSubmit: (payload: CreatePayoutMethodPayload) => void;
}

type Step = "choose" | "mobile-money" | "bank-transfer";

export function AddPayoutMethodDialog({
  open,
  onOpenChange,
  hasExistingMethods,
  isPending,
  errorMessage,
  onSubmit,
}: AddPayoutMethodDialogProps) {
  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="md" showCloseButton={false}>
        <Body
          // Re-key on open so successive open/close cycles always start
          // on the chooser with empty fields.
          key={open ? "open" : "closed"}
          hasExistingMethods={hasExistingMethods}
          isPending={isPending}
          errorMessage={errorMessage}
          onCancel={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      </KaduDialogContent>
    </KaduDialog>
  );
}

interface BodyProps {
  hasExistingMethods: boolean;
  isPending: boolean;
  errorMessage?: string;
  onCancel: () => void;
  onSubmit: (payload: CreatePayoutMethodPayload) => void;
}

function Body({
  hasExistingMethods,
  isPending,
  errorMessage,
  onCancel,
  onSubmit,
}: BodyProps) {
  const [step, setStep] = useState<Step>("choose");

  if (step === "choose") {
    return (
      <ChooseStep
        onPickMobileMoney={() => setStep("mobile-money")}
        onPickBankTransfer={() => setStep("bank-transfer")}
        onCancel={onCancel}
        isPending={isPending}
      />
    );
  }
  if (step === "mobile-money") {
    return (
      <MobileMoneyStep
        hasExistingMethods={hasExistingMethods}
        isPending={isPending}
        errorMessage={errorMessage}
        onBack={() => setStep("choose")}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />
    );
  }
  return (
    <BankTransferStep
      hasExistingMethods={hasExistingMethods}
      isPending={isPending}
      errorMessage={errorMessage}
      onBack={() => setStep("choose")}
      onCancel={onCancel}
      onSubmit={onSubmit}
    />
  );
}

// ─── Chooser ─────────────────────────────────────────────────────────────────

interface ChooseStepProps {
  onPickMobileMoney: () => void;
  onPickBankTransfer: () => void;
  onCancel: () => void;
  isPending: boolean;
}

function ChooseStep({
  onPickMobileMoney,
  onPickBankTransfer,
  onCancel,
  isPending,
}: ChooseStepProps) {
  return (
    <div className="flex flex-col gap-4">
      <KaduDialogHeader>
        <KaduDialogTitle>Add Payout Method</KaduDialogTitle>
        <KaduDialogDescription>
          Choose how you want to receive withdrawals.
        </KaduDialogDescription>
      </KaduDialogHeader>

      <div className="grid grid-cols-1 gap-3">
        <ChoiceTile
          icon={<Smartphone aria-hidden className="size-5 text-kadu-text" />}
          title="Mobile Money"
          subtitle="MTN Liberia · Orange · Lonestar Cell"
          onClick={onPickMobileMoney}
        />
        <ChoiceTile
          icon={<Building2 aria-hidden className="size-5 text-kadu-text" />}
          title="Bank Transfer"
          subtitle="Ecobank · LBDI · UBA · GT Bank · First International"
          onClick={onPickBankTransfer}
        />
      </div>

      <KaduDialogFooter>
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
      </KaduDialogFooter>
    </div>
  );
}

// ─── Mobile Money form ───────────────────────────────────────────────────────

interface MoMoStepProps {
  hasExistingMethods: boolean;
  isPending: boolean;
  errorMessage?: string;
  onBack: () => void;
  onCancel: () => void;
  onSubmit: (payload: CreatePayoutMethodPayload) => void;
}

function MobileMoneyStep({
  hasExistingMethods,
  isPending,
  errorMessage,
  onBack,
  onCancel,
  onSubmit,
}: MoMoStepProps) {
  const [provider, setProvider] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [holder, setHolder] = useState<string>("");
  const [makeDefault, setMakeDefault] = useState<boolean>(!hasExistingMethods);

  const phoneDigits = phone.replace(/\D/g, "");
  const isPhoneValid = phoneDigits.length === 9;
  const canSubmit =
    provider.length > 0 &&
    isPhoneValid &&
    holder.trim().length > 0 &&
    !isPending;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    const last4 = phoneDigits.slice(-4);
    onSubmit({
      type: "MOBILE_MONEY",
      label: `${provider} ····${last4}`,
      provider,
      phoneNumber: `${PHONE_PREFIX}${phoneDigits}`,
      accountHolderName: holder.trim(),
      isDefault: makeDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <StepHeader
        title="Mobile Money"
        description="Add the Mobile Money account where your withdrawals will land."
        onBack={onBack}
        backDisabled={isPending}
      />

      <Field id="momo-provider" label="Provider">
        <select
          id="momo-provider"
          required
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          className={cn(textInputClass, "appearance-none pr-10")}
        >
          <option value="" disabled hidden>
            Select a provider
          </option>
          {MOBILE_MONEY_PROVIDERS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </Field>

      <Field id="momo-phone" label="Phone number">
        <div className={cn(textInputClass, "flex items-center gap-2 px-3 py-0")}>
          <span className="select-none border-r border-[#eeeff2] py-2 pr-2 font-geist text-[14px] text-kadu-description">
            {PHONE_PREFIX}
          </span>
          <input
            id="momo-phone"
            type="tel"
            required
            inputMode="numeric"
            placeholder="770 001 234"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="flex-1 bg-transparent py-2 font-geist text-[14px] text-kadu-text outline-none placeholder:text-kadu-description"
          />
        </div>
        {phone.length > 0 && !isPhoneValid && (
          <p
            role="alert"
            className="font-geist text-[12px] text-kadu-danger"
          >
            Enter a 9-digit Liberian mobile number.
          </p>
        )}
      </Field>

      <Field id="momo-holder" label="Account holder name">
        <input
          id="momo-holder"
          type="text"
          required
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Sarah Johnson"
          className={textInputClass}
        />
      </Field>

      <DefaultCheckbox
        checked={makeDefault}
        onChange={setMakeDefault}
        hasExistingMethods={hasExistingMethods}
      />

      {errorMessage && (
        <p role="alert" className="font-geist text-[13px] text-kadu-danger">
          {errorMessage}
        </p>
      )}

      <FormFooter
        onCancel={onCancel}
        canSubmit={canSubmit}
        isPending={isPending}
      />
    </form>
  );
}

// ─── Bank Transfer form ──────────────────────────────────────────────────────

interface BankStepProps {
  hasExistingMethods: boolean;
  isPending: boolean;
  errorMessage?: string;
  onBack: () => void;
  onCancel: () => void;
  onSubmit: (payload: CreatePayoutMethodPayload) => void;
}

function BankTransferStep({
  hasExistingMethods,
  isPending,
  errorMessage,
  onBack,
  onCancel,
  onSubmit,
}: BankStepProps) {
  const [bankName, setBankName] = useState<string>("");
  const [accountNumber, setAccountNumber] = useState<string>("");
  const [holder, setHolder] = useState<string>("");
  const [makeDefault, setMakeDefault] = useState<boolean>(!hasExistingMethods);

  const accountDigits = accountNumber.replace(/\D/g, "");
  // Liberian bank account numbers vary by bank — accept 8–14 digits to
  // cover the common range without locking out edge cases.
  const isAccountValid =
    accountDigits.length >= 8 && accountDigits.length <= 14;
  const canSubmit =
    bankName.length > 0 &&
    isAccountValid &&
    holder.trim().length > 0 &&
    !isPending;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit) return;
    const last4 = accountDigits.slice(-4);
    onSubmit({
      type: "BANK_TRANSFER",
      label: `${bankName} ····${last4}`,
      bankName,
      accountNumber: accountDigits,
      accountHolderName: holder.trim(),
      isDefault: makeDefault,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <StepHeader
        title="Bank Transfer"
        description="Add the bank account where your withdrawals will land."
        onBack={onBack}
        backDisabled={isPending}
      />

      <Field id="bank-name" label="Bank">
        <select
          id="bank-name"
          required
          value={bankName}
          onChange={(e) => setBankName(e.target.value)}
          className={cn(textInputClass, "appearance-none pr-10")}
        >
          <option value="" disabled hidden>
            Select a bank
          </option>
          {LIBERIAN_BANKS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </Field>

      <Field id="bank-account" label="Account number">
        <input
          id="bank-account"
          type="text"
          required
          inputMode="numeric"
          placeholder="0123456789"
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          className={textInputClass}
        />
        {accountNumber.length > 0 && !isAccountValid && (
          <p role="alert" className="font-geist text-[12px] text-kadu-danger">
            Enter an 8–14 digit account number.
          </p>
        )}
      </Field>

      <Field id="bank-holder" label="Account holder name">
        <input
          id="bank-holder"
          type="text"
          required
          value={holder}
          onChange={(e) => setHolder(e.target.value)}
          placeholder="Sarah Johnson"
          className={textInputClass}
        />
      </Field>

      <DefaultCheckbox
        checked={makeDefault}
        onChange={setMakeDefault}
        hasExistingMethods={hasExistingMethods}
      />

      {errorMessage && (
        <p role="alert" className="font-geist text-[13px] text-kadu-danger">
          {errorMessage}
        </p>
      )}

      <FormFooter
        onCancel={onCancel}
        canSubmit={canSubmit}
        isPending={isPending}
      />
    </form>
  );
}

// ─── Shared sub-components ───────────────────────────────────────────────────

interface ChoiceTileProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick?: () => void;
  disabled?: boolean;
}

function ChoiceTile({ icon, title, subtitle, onClick, disabled }: ChoiceTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center gap-3 rounded-[8px] border border-[#eeeff2] bg-white p-4 text-left",
        "transition-colors",
        disabled
          ? "cursor-not-allowed opacity-60"
          : "hover:border-kadu-navy hover:bg-[#f6f7f9]",
      )}
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f4f4f4]">
        {icon}
      </div>
      <div className="flex flex-col">
        <span className="font-geist text-[14px] font-medium text-kadu-text">
          {title}
        </span>
        <span className="font-geist text-[12px] text-kadu-description">
          {subtitle}
        </span>
      </div>
    </button>
  );
}

interface StepHeaderProps {
  title: string;
  description: string;
  onBack: () => void;
  backDisabled: boolean;
}

function StepHeader({ title, description, onBack, backDisabled }: StepHeaderProps) {
  return (
    <KaduDialogHeader>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          aria-label="Back to method type"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-kadu-description transition-colors hover:bg-[#f6f7f9] hover:text-kadu-text disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ArrowLeft aria-hidden className="size-4" />
        </button>
        <KaduDialogTitle>{title}</KaduDialogTitle>
      </div>
      <KaduDialogDescription>{description}</KaduDialogDescription>
    </KaduDialogHeader>
  );
}

interface DefaultCheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  hasExistingMethods: boolean;
}

function DefaultCheckbox({
  checked,
  onChange,
  hasExistingMethods,
}: DefaultCheckboxProps) {
  return (
    <label className="flex items-center gap-2 font-geist text-[13px] text-kadu-text">
      <input
        type="checkbox"
        checked={checked}
        disabled={!hasExistingMethods}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4"
      />
      <span>
        {hasExistingMethods
          ? "Make this my default payout method"
          : "First method — set as default automatically"}
      </span>
    </label>
  );
}

interface FormFooterProps {
  onCancel: () => void;
  canSubmit: boolean;
  isPending: boolean;
}

function FormFooter({ onCancel, canSubmit, isPending }: FormFooterProps) {
  return (
    <KaduDialogFooter>
      <button
        type="button"
        onClick={onCancel}
        disabled={isPending}
        className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={!canSubmit}
        className="inline-flex items-center justify-center gap-2 rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending && <Loader2 aria-hidden className="size-4 animate-spin" />}
        {isPending ? "Saving…" : "Save"}
      </button>
    </KaduDialogFooter>
  );
}

interface FieldProps {
  id: string;
  label: string;
  children: React.ReactNode;
}

function Field({ id, label, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="font-inter text-[14px] font-medium text-kadu-text"
      >
        {label}
      </label>
      {children}
    </div>
  );
}

const textInputClass = cn(
  "w-full rounded-[8px] border border-[#eeeff2] bg-white",
  "px-3 py-2 font-geist text-[14px] text-kadu-text",
  "outline-none transition-colors placeholder:text-kadu-description",
  "focus:border-kadu-navy",
);
