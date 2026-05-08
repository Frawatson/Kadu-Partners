/**
 * Withdraw — Figma 1394:12445 (form) + 1394:12837 (success).
 *
 * Form: amount input · payout method dropdown · live fee/net summary ·
 * Withdraw CTA. POST `/wallet/withdrawals` and on success swap in-page
 * to the celebratory record card.
 *
 * Pre-fill amount via `?amount=<cents>` so the wallet's "Withdraw Now"
 * link can deep-link with the available balance.
 *
 * The fee math here mirrors the MSW handler (1% with 50¢ minimum) so
 * the UI's live summary matches what the server quotes back. The real
 * backend should expose a `/withdraw-quote` endpoint that both sides
 * consume so we can drop this duplication — flagged in
 * docs/backlog/build/phase-7-wallet.md (Risks #6).
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  PartyPopper,
  Wallet as WalletIcon,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { useActiveLocation } from "@/stores/location.store";
import {
  centsToInputValue,
  formatCents,
  localeForCountry,
  parseToCents,
} from "@/lib/money";
import { cn, formatDateTime } from "@/lib/utils";
import type { AppError } from "@/types/api";
import type {
  PayoutMethod,
  WalletSummary,
  WithdrawalRecord,
} from "@/types/wallet";

// Mirror of `calcFee` in src/mocks/handlers/wallet.ts. When the real
// backend lands, this should be replaced with a `/withdraw-quote`
// fetch so the UI never disagrees with the server.
const FEE_MIN_CENTS = 50;
const FEE_RATE = 0.01;
function calcFee(amountCents: number): number {
  if (amountCents <= 0) return 0;
  return Math.max(FEE_MIN_CENTS, Math.ceil(amountCents * FEE_RATE));
}

async function fetchSummary(): Promise<WalletSummary> {
  const res = await apiClient.get<WalletSummary>("/wallet");
  return res.data;
}
async function fetchMethods(): Promise<PayoutMethod[]> {
  const res = await apiClient.get<PayoutMethod[]>("/wallet/payout-methods");
  return res.data;
}

interface WithdrawRequestBody {
  amount: number;
  payoutMethodId: string;
}

export function WithdrawPage() {
  const summaryQuery = useQuery({
    queryKey: ["wallet"],
    queryFn: fetchSummary,
  });
  const methodsQuery = useQuery({
    queryKey: ["payout-methods"],
    queryFn: fetchMethods,
  });

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/wallet"
        className="inline-flex items-center gap-1 self-start font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to Wallet
      </Link>
      <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
        Request Withdrawal
      </h1>

      <Body summaryQuery={summaryQuery} methodsQuery={methodsQuery} />
    </div>
  );
}

interface BodyProps {
  summaryQuery: UseQueryResult<WalletSummary>;
  methodsQuery: UseQueryResult<PayoutMethod[]>;
}

function Body({ summaryQuery, methodsQuery }: BodyProps) {
  if (summaryQuery.isLoading || methodsQuery.isLoading) {
    return <Loading />;
  }
  if (summaryQuery.isError || methodsQuery.isError) {
    const err = (summaryQuery.error ?? methodsQuery.error) as
      | AppError
      | null
      | undefined;
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {err?.message ?? "We couldn't load the withdraw form. Try again."}
      </div>
    );
  }
  const summary = summaryQuery.data;
  const methods = methodsQuery.data ?? [];
  if (!summary) {
    return <Loading />;
  }
  return <WithdrawFlow summary={summary} methods={methods} />;
}

function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[240px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
    >
      <Loader2 aria-hidden className="size-6 animate-spin" />
      <span className="ml-2 font-geist text-[14px]">Loading…</span>
    </div>
  );
}

interface WithdrawFlowProps {
  summary: WalletSummary;
  methods: readonly PayoutMethod[];
}

function WithdrawFlow({ summary, methods }: WithdrawFlowProps) {
  const queryClient = useQueryClient();
  const [record, setRecord] = useState<WithdrawalRecord | null>(null);

  const mutation = useMutation({
    mutationFn: async (body: WithdrawRequestBody) => {
      const res = await apiClient.post<WithdrawalRecord>(
        "/wallet/withdrawals",
        body,
      );
      return res.data;
    },
    onSuccess: (data) => {
      // The new transaction + decremented balance live on the server
      // mock; invalidate so a refetch picks them up when the user
      // navigates back to the wallet overview.
      queryClient.invalidateQueries({ queryKey: ["wallet"] }).catch(() => {});
      queryClient
        .invalidateQueries({ queryKey: ["wallet-transactions"] })
        .catch(() => {});
      setRecord(data);
    },
    onError: (err: AppError) => {
      console.error("[withdraw] failed:", err.message);
    },
  });

  if (record) {
    return <WithdrawSuccess record={record} />;
  }

  return (
    <WithdrawForm
      summary={summary}
      methods={methods}
      isPending={mutation.isPending}
      errorMessage={(mutation.error as AppError | undefined)?.message}
      onSubmit={(body) => mutation.mutate(body)}
    />
  );
}

// ─── Form ───────────────────────────────────────────────────────────────────

interface WithdrawFormProps {
  summary: WalletSummary;
  methods: readonly PayoutMethod[];
  isPending: boolean;
  errorMessage?: string;
  onSubmit: (body: WithdrawRequestBody) => void;
}

function WithdrawForm({
  summary,
  methods,
  isPending,
  errorMessage,
  onSubmit,
}: WithdrawFormProps) {
  const [searchParams] = useSearchParams();
  const activeLocation = useActiveLocation();
  const locale = localeForCountry(activeLocation?.address.country);

  const initialAmount = readPrefilledAmount(searchParams.get("amount"));
  const [amount, setAmount] = useState<string>(initialAmount);
  const initialMethod = methods.find((m) => m.isDefault) ?? methods[0];
  const [methodId, setMethodId] = useState<string>(initialMethod?.id ?? "");

  const cents = parseToCents(amount);
  const isAmountValid = cents !== null && cents > 0;
  const isOverBalance = cents !== null && cents > summary.availableBalance;
  const isMethodValid = methodId.length > 0;

  const fee = isAmountValid ? calcFee(cents) : 0;
  const subtotalCents = isAmountValid ? cents : 0;
  const netCents = Math.max(0, subtotalCents - fee);
  // Block sub-fee amounts; otherwise user could spend their balance to
  // net $0 (or be rejected by the server).
  const isBelowMinimum = cents !== null && cents > 0 && cents <= fee;

  const canSubmit =
    isAmountValid &&
    !isOverBalance &&
    !isBelowMinimum &&
    isMethodValid &&
    !isPending;

  let amountValidationMessage: string | null = null;
  if (isOverBalance) {
    amountValidationMessage = "Exceeds available balance.";
  } else if (isBelowMinimum) {
    amountValidationMessage = `Amount must exceed the ${formatCents(fee, summary.currency, locale)} fee.`;
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSubmit || cents === null) return;
    onSubmit({ amount: cents, payoutMethodId: methodId });
  };

  if (methods.length === 0) {
    return <NoMethodsState />;
  }
  if (summary.availableBalance <= 0) {
    return <NoBalanceState />;
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
        <Field id="withdraw-amount" label="Amount">
          <div
            className={cn(
              "flex items-center gap-2 rounded-[8px] border bg-white px-3 py-2",
              "border-[#eeeff2] focus-within:border-kadu-navy",
              isOverBalance && "border-kadu-danger focus-within:border-kadu-danger",
            )}
          >
            <span className="font-geist text-[16px] text-kadu-description">
              $
            </span>
            <input
              id="withdraw-amount"
              type="text"
              inputMode="decimal"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="flex-1 bg-transparent font-geist text-[16px] text-kadu-text outline-none placeholder:text-kadu-description"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-geist text-[12px] text-kadu-description">
              Available:{" "}
              <span className="font-medium text-kadu-text">
                {formatCents(summary.availableBalance, summary.currency, locale)}
              </span>
            </p>
            {amountValidationMessage && (
              <p
                role="alert"
                className="font-geist text-[12px] font-medium text-kadu-danger"
              >
                {amountValidationMessage}
              </p>
            )}
          </div>
        </Field>

        <Field id="withdraw-method" label="Payout to">
          <div className="relative">
            <select
              id="withdraw-method"
              required
              value={methodId}
              onChange={(e) => setMethodId(e.target.value)}
              className={cn(
                "h-11 w-full appearance-none rounded-[8px] border border-[#eeeff2] bg-white",
                "px-3 pr-10 font-geist text-[14px] text-kadu-text",
                "outline-none transition-colors focus:border-kadu-navy",
              )}
            >
              {methods.map((m) => (
                <option key={m.id} value={m.id}>
                  {describeMethod(m)}
                  {m.isDefault ? " · Default" : ""}
                </option>
              ))}
            </select>
          </div>
        </Field>

        <Summary
          subtotalCents={subtotalCents}
          feeCents={fee}
          netCents={netCents}
          currency={summary.currency}
          locale={locale}
        />

        {errorMessage && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
          >
            {errorMessage}
          </p>
        )}
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-[8px] bg-kadu-navy px-5 py-3 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending && <Loader2 aria-hidden className="size-4 animate-spin" />}
          {isPending ? "Submitting…" : "Withdraw"}
        </button>
      </div>
    </form>
  );
}

interface SummaryProps {
  subtotalCents: number;
  feeCents: number;
  netCents: number;
  currency: string;
  locale: string;
}

function Summary({
  subtotalCents,
  feeCents,
  netCents,
  currency,
  locale,
}: SummaryProps) {
  return (
    <dl className="flex flex-col gap-2 rounded-[8px] border border-[#eeeff2] bg-[#fafafa] p-4">
      <Row
        label="Subtotal"
        value={formatCents(subtotalCents, currency, locale)}
      />
      <Row label="Fee" value={`-${formatCents(feeCents, currency, locale)}`} />
      <div className="my-1 border-t border-[#eeeff2]" />
      <Row
        label="Net to receive"
        value={formatCents(netCents, currency, locale)}
        emphasized
      />
    </dl>
  );
}

function Row({
  label,
  value,
  emphasized,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <dt
        className={cn(
          "font-geist text-[13px]",
          emphasized ? "font-medium text-kadu-text" : "text-kadu-description",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "font-geist font-semibold text-kadu-text",
          emphasized ? "text-[16px]" : "text-[13px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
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

function NoMethodsState() {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-[8px] bg-white p-8 text-center">
      <WalletIcon aria-hidden className="size-10 text-kadu-description" />
      <div className="flex max-w-[420px] flex-col gap-2">
        <p className="font-inter text-[16px] font-medium text-kadu-text">
          Add a payout method to withdraw
        </p>
        <p className="font-geist text-[13px] text-kadu-description">
          You'll need a Mobile Money account on file before requesting a
          withdrawal.
        </p>
      </div>
      <Link
        to="/wallet/payout-methods"
        className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
      >
        Manage payout methods
      </Link>
    </div>
  );
}

function NoBalanceState() {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-4 rounded-[8px] bg-white p-8 text-center">
      <WalletIcon aria-hidden className="size-10 text-kadu-description" />
      <div className="flex max-w-[420px] flex-col gap-2">
        <p className="font-inter text-[16px] font-medium text-kadu-text">
          No funds available to withdraw
        </p>
        <p className="font-geist text-[13px] text-kadu-description">
          Once your pending earnings clear, you'll be able to withdraw from
          here.
        </p>
      </div>
      <Link
        to="/wallet"
        className="inline-flex items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
      >
        Back to Wallet
      </Link>
    </div>
  );
}

// ─── Success ────────────────────────────────────────────────────────────────

function WithdrawSuccess({ record }: { record: WithdrawalRecord }) {
  const navigate = useNavigate();
  const activeLocation = useActiveLocation();
  const locale = localeForCountry(activeLocation?.address.country);

  return (
    <section
      className="flex flex-col items-center gap-6 rounded-[8px] bg-white p-8 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="relative flex size-[120px] items-center justify-center rounded-full bg-[#fff1d6]">
        <PartyPopper aria-hidden className="size-12 text-[#e97007]" />
        <CheckCircle2
          aria-hidden
          className="absolute bottom-1 right-1 size-7 rounded-full bg-[#e97007] text-white"
        />
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="font-inter text-[24px] font-bold text-kadu-text">
          Withdrawal requested
        </h2>
        <p className="font-inter text-[14px] text-kadu-description">
          Your funds are on their way to {describeMethod(record.payoutMethod)}.
        </p>
      </div>

      <dl className="w-full max-w-[420px] divide-y divide-[#eeeff2] border-t border-[#eeeff2] text-left">
        <DetailRow label="Reference" value={record.reference} />
        <DetailRow
          label="Amount"
          value={formatCents(record.amount, record.currency, locale)}
        />
        <DetailRow
          label="Fee"
          value={`-${formatCents(record.fee, record.currency, locale)}`}
        />
        <DetailRow
          label="Net to receive"
          value={formatCents(record.netAmount, record.currency, locale)}
        />
        <DetailRow label="Submitted" value={formatDateTime(record.createdAt)} />
      </dl>

      <p className="rounded-full bg-[#dcf6dc] px-4 py-2 font-inter text-[13px] text-[#1f7a3a]">
        Funds will land in 1–2 business days.
      </p>

      <div className="flex w-full max-w-[420px] flex-col gap-2">
        <button
          type="button"
          onClick={() => navigate("/wallet")}
          className="rounded-full bg-kadu-navy px-5 py-3 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          Back to Wallet
        </button>
        <Link
          to="/wallet"
          className="rounded-full border border-[#eeeff2] bg-white px-5 py-3 text-center font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
        >
          View Transaction
        </Link>
      </div>
    </section>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3">
      <dt className="font-inter text-[13px] text-kadu-description">{label}</dt>
      <dd className="font-geist text-[13px] font-medium text-kadu-text">
        {value}
      </dd>
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Convert a cents-encoded `?amount=` URL param to the dollar string
 * the form input expects. Invalid / negative input falls back to "".
 */
function readPrefilledAmount(raw: string | null): string {
  if (!raw) return "";
  const cents = Number(raw);
  if (!Number.isFinite(cents) || cents <= 0) return "";
  return centsToInputValue(Math.floor(cents));
}

function describeMethod(method: PayoutMethod): string {
  if (method.type === "MOBILE_MONEY") {
    return method.label || method.provider;
  }
  return method.label || method.bankName;
}
