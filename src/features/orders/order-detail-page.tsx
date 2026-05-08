/**
 * Order detail — full page lands in PR-5B (S5.4 onwards). For now we
 * just confirm the order exists and surface the basics so the eye-icon
 * link from the list isn't a dead end.
 */

import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { StatusBadge } from "@/components/ui";
import { formatCents } from "@/lib/money";
import type { AppError } from "@/types/api";
import type { MaterialsOrder } from "@/types/order";

async function fetchOrder(id: string): Promise<MaterialsOrder> {
  const res = await apiClient.get<MaterialsOrder>(`/orders/${id}`);
  return res.data;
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
      <div>
        <Link
          to="/orders"
          className="inline-flex items-center gap-1 font-geist text-[14px] font-medium text-kadu-description hover:text-kadu-text"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Back to orders
        </Link>
      </div>

      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[40vh] items-center justify-center text-kadu-description"
        >
          <Loader2 aria-hidden className="size-6 animate-spin" />
          <span className="ml-2 font-geist text-[14px]">Loading order…</span>
        </div>
      )}

      {isError && (
        <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
          {(error as unknown as AppError | undefined)?.message ??
            "Order not found."}
        </div>
      )}

      {data && (
        <div className="flex flex-col gap-4 rounded-[16px] bg-white p-6">
          <div className="flex items-center gap-3">
            <h1 className="font-geist text-[24px] font-semibold text-kadu-text">
              {data.reference}
            </h1>
            <StatusBadge status={data.status} />
          </div>
          <p className="font-geist text-[14px] text-kadu-description">
            Job: {data.jobReference} · Contractor {data.contractor.name} ·
            Total {formatCents(data.baseTotal)}
          </p>
          <div className="rounded-[8px] border border-dashed border-[#eeeff2] bg-[#fafafa] p-6 text-center font-geist text-[13px] text-kadu-description">
            Full order detail (items list, totals, lifecycle actions) lands in
            PR-5B.
          </div>
        </div>
      )}
    </div>
  );
}
