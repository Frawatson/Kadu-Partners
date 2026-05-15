/**
 * Payout Methods — Figma 1394:11538.
 *
 * Header (Back to Wallet · "+ Add Payout Method" CTA) → list of saved
 * methods (or empty state). Each row is a `<PayoutMethodCard>` with
 * "Default" pill / "Set as default" link / delete trash.
 *
 * Add → `<AddPayoutMethodDialog>` which posts to /wallet/payout-methods.
 * Delete → KaduConfirmDialog (destructive) → DELETE /wallet/payout-methods/:id.
 * Set default → PATCH /wallet/payout-methods/:id { isDefault: true }.
 *
 * The MSW handlers refuse:
 *   - deleting the default while other methods exist
 *   - PATCHing isDefault: false (must promote another method first)
 * The page surfaces those server errors as inline alerts.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import { EmptyState } from "@/components/ui/empty-state";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import type { AppError } from "@/types/api";
import type { PayoutMethod } from "@/types/wallet";
import {
  AddPayoutMethodDialog,
  type CreatePayoutMethodPayload,
} from "./components/add-payout-method-dialog";
import { PayoutMethodCard } from "./components/payout-method-card";

async function fetchMethods(): Promise<PayoutMethod[]> {
  const res = await apiClient.get<PayoutMethod[]>("/wallet/payout-methods");
  return res.data;
}

export function PayoutMethodsPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["payout-methods"],
    queryFn: fetchMethods,
  });

  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<PayoutMethod | null>(null);
  // Server-error surface separate from the dialog's own form state so
  // the dialog stays mounted while the parent re-tries.
  const [addError, setAddError] = useState<string | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["payout-methods"] }).catch(() => {
      /* invalidation is best-effort */
    });
  };

  const createMutation = useMutation({
    mutationFn: async (payload: CreatePayoutMethodPayload) => {
      const res = await apiClient.post<PayoutMethod>(
        "/wallet/payout-methods",
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      invalidate();
      setAddOpen(false);
      setAddError(null);
    },
    onError: (err: AppError) => {
      setAddError(err.message || "Couldn't add the method.");
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch<PayoutMethod>(
        `/wallet/payout-methods/${id}`,
        { isDefault: true },
      );
      return res.data;
    },
    onSuccess: () => {
      invalidate();
      setPageError(null);
    },
    onError: (err: AppError) => {
      setPageError(err.message || "Couldn't set as default.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/wallet/payout-methods/${id}`);
    },
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      setPageError(null);
    },
    onError: (err: AppError) => {
      setPageError(err.message || "Couldn't delete the method.");
      setDeleting(null);
    },
  });

  const methods = data ?? [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-2">
          <Link
            to="/wallet"
            className="inline-flex items-center gap-1 self-start font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
          >
            <ArrowLeft aria-hidden className="size-4" />
            Back to Wallet
          </Link>
          <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
            Payout Methods
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddError(null);
            setAddOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          <Plus aria-hidden className="size-4" />
          Add Payout Method
        </button>
      </header>

      {pageError && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
        >
          {pageError}
        </div>
      )}

      <Body
        isLoading={isLoading}
        isError={isError}
        error={error}
        methods={methods}
        onAdd={() => {
          setAddError(null);
          setAddOpen(true);
        }}
        onSetDefault={(id) => setDefaultMutation.mutate(id)}
        onDelete={(method) => {
          setPageError(null);
          setDeleting(method);
        }}
        pendingId={
          setDefaultMutation.isPending
            ? setDefaultMutation.variables ?? null
            : null
        }
      />

      <AddPayoutMethodDialog
        open={addOpen}
        onOpenChange={(next) => {
          if (createMutation.isPending) return;
          if (!next) {
            setAddOpen(false);
            setAddError(null);
          }
        }}
        hasExistingMethods={methods.length > 0}
        isPending={createMutation.isPending}
        errorMessage={addError ?? undefined}
        onSubmit={(payload) => createMutation.mutate(payload)}
      />

      <KaduConfirmDialog
        open={deleting !== null}
        onOpenChange={(next) => {
          if (deleteMutation.isPending) return;
          if (!next) setDeleting(null);
        }}
        title="Delete this payout method?"
        description={
          deleting
            ? `${describe(deleting)} will be removed from your wallet. You won't be able to receive withdrawals to this account.`
            : "This action cannot be undone."
        }
        confirmLabel="Yes, delete"
        cancelLabel="Keep method"
        variant="destructive"
        isPending={deleteMutation.isPending}
        onConfirm={() => {
          if (deleting) deleteMutation.mutate(deleting.id);
        }}
      />
    </div>
  );
}

function describe(method: PayoutMethod): string {
  if (method.type === "MOBILE_MONEY") {
    return `${method.provider} (${method.phoneNumber})`;
  }
  return `${method.bankName} (${method.accountNumber})`;
}

interface BodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  methods: readonly PayoutMethod[];
  onAdd: () => void;
  onSetDefault: (id: string) => void;
  onDelete: (method: PayoutMethod) => void;
  pendingId: string | null;
}

function Body({
  isLoading,
  isError,
  error,
  methods,
  onAdd,
  onSetDefault,
  onDelete,
  pendingId,
}: BodyProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[240px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading methods…</span>
      </div>
    );
  }
  if (isError) {
    const message =
      (error as AppError | undefined)?.message ??
      "We couldn't load your payout methods. Please try again.";
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {message}
      </div>
    );
  }
  if (methods.length === 0) {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 rounded-[8px] bg-white">
        <EmptyState
          title="No payout methods yet"
          description="Add a Mobile Money account so you can withdraw your earnings."
        />
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          <Plus aria-hidden className="size-4" />
          Add your first method
        </button>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {methods.map((m) => (
        <li key={m.id}>
          <PayoutMethodCard
            method={m}
            isPending={pendingId === m.id}
            onSetDefault={
              m.isDefault ? undefined : () => onSetDefault(m.id)
            }
            onDelete={() => onDelete(m)}
          />
        </li>
      ))}
    </ul>
  );
}
