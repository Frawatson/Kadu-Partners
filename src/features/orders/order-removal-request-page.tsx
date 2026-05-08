/**
 * Item Removal Request — Figma 1258:16857.
 *
 * The contractor has filed a return request on a PICKED_UP order; the
 * partner reviews it here and either confirms (refund issued) or
 * rejects (status moves to RETURN_REJECTED).
 *
 * URL: `/orders/:id/removal`. Reachable from the "View Removal Request"
 * CTA on the order detail page when status is RETURN_REQUESTED. Drilling
 * to a separate route (vs. a modal) matches the design's full-page
 * treatment and keeps the URL shareable for review/audit.
 */

import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Camera,
  ListMinus,
  Loader2,
  Package,
  ShoppingBag,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { StatusBadge } from "@/components/ui";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import { cn } from "@/lib/utils";
import { formatCents } from "@/lib/money";
import { useState } from "react";
import type { AppError } from "@/types/api";
import type {
  MaterialsOrder,
  OrderLineItem,
  ReturnRequest,
} from "@/types/order";

async function fetchOrder(id: string): Promise<MaterialsOrder> {
  const res = await apiClient.get<MaterialsOrder>(`/orders/${id}`);
  return res.data;
}

interface ResolvedReturnLine {
  lineItem: OrderLineItem;
  quantity: number;
  /** Negative cents — qty * unit price. */
  adjustmentCents: number;
}

function resolveReturnLines(
  order: MaterialsOrder,
  request: ReturnRequest,
): ResolvedReturnLine[] {
  const byId = new Map(order.lineItems.map((li) => [li.id, li]));
  const resolved: ResolvedReturnLine[] = [];
  for (const entry of request.lineItems) {
    const lineItem = byId.get(entry.lineItemId);
    if (!lineItem) continue; // Defensive — backend guarantees ref integrity.
    resolved.push({
      lineItem,
      quantity: entry.quantity,
      adjustmentCents: -(entry.quantity * lineItem.unitPrice),
    });
  }
  return resolved;
}

export function OrderRemovalRequestPage() {
  const { id = "" } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder(id),
    enabled: id.length > 0,
  });

  return (
    <div className="flex flex-col gap-6">
      <Link
        to={`/orders/${id}`}
        className="inline-flex items-center gap-1 self-start font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to Order Details
      </Link>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[40vh] items-center justify-center text-kadu-description"
        >
          <Loader2 aria-hidden className="size-6 animate-spin" />
          <span className="ml-2 font-geist text-[14px]">Loading request…</span>
        </div>
      )}

      {isError && (
        <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
          {(error as unknown as AppError | undefined)?.message ??
            "Order not found."}
        </div>
      )}

      {data && <RemovalRequestBody key={data.id} order={data} />}
    </div>
  );
}

function RemovalRequestBody({ order }: { order: MaterialsOrder }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const request = order.returnRequest;
  const isResolved =
    order.status === "RETURN_CONFIRMED" || order.status === "RETURN_REJECTED";

  const approveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<MaterialsOrder>(
        `/orders/${order.id}/return-request/approve`,
        {},
      );
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] }).catch(() => {
        /* invalidation is best-effort */
      });
      setConfirmOpen(false);
      navigate(`/orders/${order.id}`);
    },
    onError: (err: AppError) => {
      console.error("[removal] approve failed:", err.message);
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<MaterialsOrder>(
        `/orders/${order.id}/return-request/reject`,
        {},
      );
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] }).catch(() => {
        /* invalidation is best-effort */
      });
      setRejectOpen(false);
      navigate(`/orders/${order.id}`);
    },
    onError: (err: AppError) => {
      console.error("[removal] reject failed:", err.message);
    },
  });

  // No request attached → nothing to review. Show a soft empty state.
  if (!request) {
    return (
      <div className="rounded-[8px] bg-white p-6 font-inter text-[14px] text-kadu-description">
        This order doesn&apos;t have a removal request attached.
      </div>
    );
  }

  const lines = resolveReturnLines(order, request);
  const totalAdjustment = lines.reduce(
    (sum, l) => sum + l.adjustmentCents,
    0,
  );

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-[8px] bg-white p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="font-inter text-[24px] font-semibold tracking-[-0.4px] text-kadu-text">
              Item Removal Request
            </h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="font-inter text-[13px] text-kadu-description">
            Review the requested changes for Order #{order.reference}
          </p>
        </div>
        {!isResolved && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              disabled={approveMutation.isPending || rejectMutation.isPending}
              className="rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              Confirm Removal
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={approveMutation.isPending || rejectMutation.isPending}
              className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reject Removal
            </button>
          </div>
        )}
      </header>

      <RequestedForRemovalCard
        lines={lines}
        totalAdjustmentCents={totalAdjustment}
      />

      <ContractorNoteCard reason={request.reason} />

      {request.photoUrls.length > 0 && (
        <PhotoEvidenceCard photoUrls={request.photoUrls} />
      )}

      <KaduConfirmDialog
        open={confirmOpen}
        onOpenChange={(next) => {
          if (!approveMutation.isPending) setConfirmOpen(next);
        }}
        title="Confirm this removal?"
        description={`Approving will refund the contractor for the listed items. The order's status will become Return Confirmed.`}
        confirmLabel="Yes, confirm removal"
        cancelLabel="Keep reviewing"
        isPending={approveMutation.isPending}
        onConfirm={() => approveMutation.mutate()}
      />

      <KaduConfirmDialog
        open={rejectOpen}
        onOpenChange={(next) => {
          if (!rejectMutation.isPending) setRejectOpen(next);
        }}
        title="Reject this removal?"
        description={`Rejecting will leave the order as PICKED_UP. The contractor will be notified that the request was declined.`}
        confirmLabel="Yes, reject removal"
        cancelLabel="Keep reviewing"
        variant="destructive"
        isPending={rejectMutation.isPending}
        onConfirm={() => rejectMutation.mutate()}
      />
    </>
  );
}

function RequestedForRemovalCard({
  lines,
  totalAdjustmentCents,
}: {
  lines: readonly ResolvedReturnLine[];
  totalAdjustmentCents: number;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <ShoppingBag aria-hidden className="size-6 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Requested for Removal
        </h2>
      </header>

      <div className="overflow-x-auto rounded-[8px] border border-[#eeeff2]">
        <table className="w-full min-w-[640px] table-auto">
          <thead className="bg-[#f6f7f9]">
            <tr>
              <ColHeader>Items</ColHeader>
              <ColHeader>QTY</ColHeader>
              <ColHeader>Base Price</ColHeader>
              <ColHeader className="text-right">Price Adjustment</ColHeader>
            </tr>
          </thead>
          <tbody>
            {lines.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-6 text-center font-inter text-[13px] text-kadu-description"
                >
                  No items in this request.
                </td>
              </tr>
            ) : (
              lines.map((row) => (
                <tr
                  key={row.lineItem.id}
                  className="border-t border-[#eeeff2] first:border-t-0"
                >
                  <td className="px-4 py-4 align-middle">
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden
                        className="flex size-10 shrink-0 items-center justify-center rounded-[8px] bg-[#f4f4f4] text-kadu-description"
                      >
                        <Package className="size-4" />
                      </div>
                      <span className="font-geist text-[12px] font-medium uppercase tracking-[0.5px] text-kadu-text">
                        {row.lineItem.itemName}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-text">
                    {row.quantity}
                  </td>
                  <td className="px-4 py-4 align-middle font-geist text-[12px] text-kadu-text">
                    {formatCents(row.lineItem.unitPrice)}
                  </td>
                  <td className="px-4 py-4 text-right align-middle font-geist text-[12px] font-medium text-[#a31818]">
                    {formatCents(row.adjustmentCents)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {lines.length > 0 && (
            <tfoot>
              <tr className="border-t border-[#eeeff2]">
                <td
                  colSpan={3}
                  className="px-4 py-3 text-right font-inter text-[13px] text-kadu-description"
                >
                  Total adjustment
                </td>
                <td className="px-4 py-3 text-right font-geist text-[14px] font-semibold text-[#a31818]">
                  {formatCents(totalAdjustmentCents)}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </section>
  );
}

function ContractorNoteCard({ reason }: { reason: string | undefined }) {
  return (
    <section className="flex flex-col gap-3 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <ListMinus aria-hidden className="size-5 text-kadu-text" />
        <h2 className="font-inter text-[14px] font-medium text-kadu-text">
          Contractor Note
        </h2>
      </header>
      <p className="whitespace-pre-line font-inter text-[13px] leading-[20px] text-kadu-text">
        {reason?.trim() ? reason : "No note provided."}
      </p>
    </section>
  );
}

function PhotoEvidenceCard({ photoUrls }: { photoUrls: readonly string[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <Camera aria-hidden className="size-5 text-kadu-text" />
        <h2 className="font-inter text-[14px] font-medium text-kadu-text">
          Photo Evidence
        </h2>
      </header>
      <ul className="flex flex-wrap gap-3">
        {photoUrls.map((url) => (
          <li
            key={url}
            className="relative size-[120px] overflow-hidden rounded-[8px] bg-[#f4f4f4]"
          >
            <img
              src={url}
              alt="Return-request evidence"
              className="size-full object-cover"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface ColHeaderProps {
  children: React.ReactNode;
  className?: string;
}

function ColHeader({ children, className }: ColHeaderProps) {
  return (
    <th
      scope="col"
      className={cn(
        "px-4 py-3 text-left font-geist text-[12px] font-medium uppercase tracking-[-0.24px] text-kadu-description",
        className,
      )}
    >
      {children}
    </th>
  );
}
