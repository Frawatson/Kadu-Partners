/**
 * Order Detail — Figma 1258:10664 (default) + 1562:2973 (confirm modal)
 * + 1258:12932 (pickup code) + 1258:14082 (pickup success).
 *
 * Layout:
 *   Back → Order header (title + status pill + placed-at + actions)
 *   Two-up cards: Contractor Information | Financial Summary
 *   Ordered items table (status-aware editable inputs + selection)
 *   Status-aware footer CTAs
 *   Modals: Confirm Items, Cancel Order, Confirm Pickup (+ success)
 *
 * The page is the only screen wired to lifecycle mutations in PR-5B:
 *   - POST /orders/:id/confirm-items     (NEW/FUNDED → PREPARING)
 *   - POST /orders/:id/cancel             (NEW/FUNDED/CONFIRMED/PREPARING → CANCELLED)
 *   - POST /orders/:id/confirm-pickup     (READY_FOR_PICKUP → PICKED_UP)
 */

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  IdCard,
  Loader2,
  Mail,
  Phone,
  ShoppingBag,
  User,
  Wallet,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { StatusBadge } from "@/components/ui";
import { formatCents } from "@/lib/money";
import { cn, formatDateTime } from "@/lib/utils";
import type { AppError } from "@/types/api";
import type { MaterialsOrder, OrderStatus } from "@/types/order";
import { ConfirmItemsDialog } from "./components/confirm-items-dialog";
import { ConfirmPickupDialog } from "./components/confirm-pickup-dialog";
import { OrderItemsTable } from "./components/order-items-table";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";

const EDITABLE_STATUSES: OrderStatus[] = ["NEW", "FUNDED"];
const CANCELLABLE_STATUSES: OrderStatus[] = [
  "NEW",
  "FUNDED",
  "CONFIRMED",
  "PREPARING",
];
const PICKUP_READY_STATUSES: OrderStatus[] = ["READY_FOR_PICKUP", "PREPARING"];

async function fetchOrder(id: string): Promise<MaterialsOrder> {
  const res = await apiClient.get<MaterialsOrder>(`/orders/${id}`);
  return res.data;
}

interface VerifiedQtyPayload {
  lineItems: { lineItemId: string; verifiedQuantity: number }[];
}

export function OrderDetailPage() {
  const { id = "" } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["order", id],
    queryFn: () => fetchOrder(id),
    enabled: id.length > 0,
  });

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1 self-start font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Back to Orders
      </Link>

      {isLoading && <DetailLoading />}
      {isError && <DetailError error={error} />}
      {data && <OrderDetailBody key={data.id} order={data} />}
    </div>
  );
}

/**
 * Detail body owns the local UI state (verified quantities, selection,
 * dialog open/close flags). Keyed by order id from the parent so a
 * navigation to a different order remounts with fresh state — without
 * needing a useEffect to re-seed.
 */
function OrderDetailBody({ order }: { order: MaterialsOrder }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const [verifiedQty, setVerifiedQty] = useState<Record<string, number>>(() => {
    const seed: Record<string, number> = {};
    for (const li of order.lineItems) {
      seed[li.id] = li.quantity;
    }
    return seed;
  });
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(order.lineItems.map((li) => li.id)),
  );
  const [confirmItemsOpen, setConfirmItemsOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [pickupOpen, setPickupOpen] = useState(false);
  const [pickupConfirmed, setPickupConfirmed] = useState(false);

  const confirmItemsMutation = useMutation({
    mutationFn: async (payload: VerifiedQtyPayload) => {
      const res = await apiClient.post<MaterialsOrder>(
        `/orders/${order.id}/confirm-items`,
        payload,
      );
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] }).catch(() => {
        /* invalidation is best-effort */
      });
      setConfirmItemsOpen(false);
    },
    onError: (err: AppError) => {
      console.error("[order] confirm-items failed:", err.message);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<MaterialsOrder>(
        `/orders/${order.id}/cancel`,
        {},
      );
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] }).catch(() => {
        /* invalidation is best-effort */
      });
      setCancelOpen(false);
    },
    onError: (err: AppError) => {
      console.error("[order] cancel failed:", err.message);
    },
  });

  const confirmPickupMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<MaterialsOrder>(
        `/orders/${order.id}/confirm-pickup`,
        {},
      );
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["order", order.id], updated);
      queryClient.invalidateQueries({ queryKey: ["orders"] }).catch(() => {
        /* invalidation is best-effort */
      });
      setPickupConfirmed(true);
    },
    onError: (err: AppError) => {
      console.error("[order] confirm-pickup failed:", err.message);
    },
  });

  return (
    <>
      <DetailContent
        order={order}
        verifiedQty={verifiedQty}
        selected={selected}
        onVerifiedQtyChange={(lineItemId, v) =>
          setVerifiedQty((prev) => ({ ...prev, [lineItemId]: v }))
        }
        onSelectChange={setSelected}
        onConfirmItems={() => setConfirmItemsOpen(true)}
        onCancelOrder={() => setCancelOpen(true)}
        onConfirmPickup={() => {
          setPickupConfirmed(false);
          setPickupOpen(true);
        }}
        onViewRemovalRequest={() => navigate(`/orders/${order.id}/removal`)}
      />

      <ConfirmItemsDialog
        open={confirmItemsOpen}
        onOpenChange={setConfirmItemsOpen}
        order={order}
        verifiedQty={verifiedQty}
        selected={selected}
        isPending={confirmItemsMutation.isPending}
        onConfirm={() => {
          const payload: VerifiedQtyPayload = {
            lineItems: order.lineItems
              .filter((li) => selected.has(li.id))
              .map((li) => ({
                lineItemId: li.id,
                verifiedQuantity: verifiedQty[li.id] ?? li.quantity,
              })),
          };
          confirmItemsMutation.mutate(payload);
        }}
      />

      <KaduConfirmDialog
        open={cancelOpen}
        onOpenChange={(next) => {
          if (!cancelMutation.isPending) setCancelOpen(next);
        }}
        title="Cancel this order?"
        description={`Cancellation can't be undone. The contractor will be refunded for ${order.reference}.`}
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        variant="destructive"
        isPending={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate()}
      />

      <ConfirmPickupDialog
        open={pickupOpen}
        onOpenChange={(next) => {
          if (!confirmPickupMutation.isPending) {
            setPickupOpen(next);
            if (!next) setPickupConfirmed(false);
          }
        }}
        order={order}
        isConfirmed={pickupConfirmed}
        isPending={confirmPickupMutation.isPending}
        onConfirm={() => confirmPickupMutation.mutate()}
      />
    </>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function DetailLoading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center text-kadu-description"
    >
      <Loader2 aria-hidden className="size-6 animate-spin" />
      <span className="ml-2 font-geist text-[14px]">Loading order…</span>
    </div>
  );
}

function DetailError({ error }: { error: unknown }) {
  const message =
    (error as AppError | undefined)?.message ?? "Order not found.";
  return (
    <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
      {message}
    </div>
  );
}

interface DetailContentProps {
  order: MaterialsOrder;
  verifiedQty: Record<string, number>;
  selected: ReadonlySet<string>;
  onVerifiedQtyChange: (lineItemId: string, value: number) => void;
  onSelectChange: (next: ReadonlySet<string>) => void;
  onConfirmItems: () => void;
  onCancelOrder: () => void;
  onConfirmPickup: () => void;
  onViewRemovalRequest: () => void;
}

function DetailContent({
  order,
  verifiedQty,
  selected,
  onVerifiedQtyChange,
  onSelectChange,
  onConfirmItems,
  onCancelOrder,
  onConfirmPickup,
  onViewRemovalRequest,
}: DetailContentProps) {
  const isEditable = EDITABLE_STATUSES.includes(order.status);
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);
  const canConfirmPickup = PICKUP_READY_STATUSES.includes(order.status);
  const hasReturnRequest =
    order.status === "RETURN_REQUESTED" && Boolean(order.returnRequest);
  const placedAt = formatDateTime(order.createdAt);

  const taxCents = 0; // No tax in mocks; design shows the row anyway.
  const totalCents = order.baseTotal + taxCents;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-[8px] bg-white p-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-3">
            <h1 className="font-inter text-[24px] font-semibold tracking-[-0.4px] text-kadu-text">
              Order #{order.reference}
            </h1>
            <StatusBadge status={order.status} />
          </div>
          <p className="font-inter text-[13px] text-kadu-description">
            Placed on {placedAt}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isEditable && (
            <button
              type="button"
              onClick={onConfirmItems}
              disabled={selected.size === 0}
              className="rounded-full border border-[#eeeff2] bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Confirm Items Available
            </button>
          )}
          {canConfirmPickup && (
            <button
              type="button"
              onClick={onConfirmPickup}
              className="rounded-full bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
            >
              Confirm Pickup
            </button>
          )}
          {hasReturnRequest && (
            <button
              type="button"
              onClick={onViewRemovalRequest}
              className="rounded-full bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
            >
              View Removal Request
            </button>
          )}
          {canCancel && (
            <button
              type="button"
              onClick={onCancelOrder}
              className="rounded-full border border-[#eeeff2] bg-white px-4 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9]"
            >
              Cancel Order
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <ContractorInfoCard order={order} />
        <FinancialSummaryCard
          subtotalCents={order.baseTotal}
          taxCents={taxCents}
          totalCents={totalCents}
        />
      </div>

      <OrderItemsTable
        order={order}
        verifiedQty={verifiedQty}
        onVerifiedQtyChange={onVerifiedQtyChange}
        selected={selected}
        onSelectChange={onSelectChange}
        editable={isEditable}
        compact={hasReturnRequest}
      />

      {isEditable && (
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Send For Customer Approval — coming soon"
            className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-description opacity-60 cursor-not-allowed"
          >
            Send For Customer Approval
          </button>
          <button
            type="button"
            onClick={onConfirmItems}
            disabled={selected.size === 0}
            className={cn(
              "rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white",
              "transition-colors hover:bg-kadu-navy-dark",
              "disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            Confirm All Items
          </button>
        </div>
      )}
    </>
  );
}

function ContractorInfoCard({ order }: { order: MaterialsOrder }) {
  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <IdCard aria-hidden className="size-6 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Contractor Information
        </h2>
      </header>
      <dl className="flex flex-col gap-3">
        <Field label="Full Name" icon={<User className="size-5" />}>
          {order.contractor.name}
        </Field>
        <Field label="Phone Number" icon={<Phone className="size-5" />}>
          {order.contractor.phone}
        </Field>
        <Field label="Job Reference" icon={<ShoppingBag className="size-5" />}>
          #{order.jobReference}
          {order.jobType ? ` (${order.jobType})` : ""}
        </Field>
        <Field label="Email" icon={<Mail className="size-5" />}>
          <span className="inline-flex items-center gap-1">
            {/* Email isn't tracked on contractor today — flag for future. */}
            <span className="text-kadu-description italic">Not provided</span>
          </span>
        </Field>
      </dl>
    </section>
  );
}

function FinancialSummaryCard({
  subtotalCents,
  taxCents,
  totalCents,
}: {
  subtotalCents: number;
  taxCents: number;
  totalCents: number;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-[8px] bg-white p-6">
      <header className="flex items-center gap-2">
        <Wallet aria-hidden className="size-6 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          Financial Summary
        </h2>
      </header>
      <dl className="flex flex-col gap-3">
        <Row label="Subtotal" value={formatCents(subtotalCents)} />
        <Row label="Tax" value={formatCents(taxCents)} />
        <div className="border-t border-[#eeeff2]" />
        <Row
          label="Total (Your Price)"
          value={formatCents(totalCents)}
          emphasized
        />
      </dl>
    </section>
  );
}

function Field({
  label,
  icon,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex w-[140px] shrink-0 items-center gap-1.5 text-kadu-description">
        <span aria-hidden>{icon}</span>
        <dt className="font-inter text-[13px] tracking-[-0.42px]">{label}</dt>
      </div>
      <dd className="flex-1 font-inter text-[13px] font-medium text-kadu-text">
        {children}
      </dd>
    </div>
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
          "font-inter text-[13px]",
          emphasized
            ? "text-kadu-text font-medium"
            : "text-kadu-description",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "font-geist font-semibold text-kadu-text",
          emphasized ? "text-[18px]" : "text-[14px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

