/**
 * ReviewKpiCards — top row of four metrics from the Reviews Figma.
 *
 *   Average Rating (avg)   · Total Reviews (count)
 *   Positive (% 4–5★)      · Response Rate (% replied)
 *
 * Computed entirely from the `ReviewSummary` shape so the cards
 * stay stable as the user toggles the sentiment tabs below.
 */

import { MessageSquare, RefreshCw, Star, ThumbsUp } from "lucide-react";
import type { ReviewSummary } from "@/types/review";

interface ReviewKpiCardsProps {
  summary: ReviewSummary;
}

export function ReviewKpiCards({ summary }: ReviewKpiCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="Average Rating"
        value={summary.average.toFixed(1)}
        icon={<Star className="size-7 text-[#e97007]" />}
      />
      <KpiCard
        label="Total Reviews"
        value={String(summary.total)}
        icon={<MessageSquare className="size-7 text-kadu-navy" />}
      />
      <KpiCard
        label="Positive"
        value={`${summary.positiveRate}%`}
        icon={<ThumbsUp className="size-7 text-[#1f7a3a]" />}
      />
      <KpiCard
        label="Response Rate"
        value={`${summary.responseRate}%`}
        icon={<RefreshCw className="size-7 text-[#1d3fa8]" />}
      />
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
}

function KpiCard({ label, value, icon }: KpiCardProps) {
  // Intentionally `<div>` (not `<article>`): review rows are the
  // canonical articles in this view, and tests rely on
  // `getAllByRole("article")` to enumerate them.
  return (
    <div className="flex flex-col gap-3 rounded-[12px] bg-white p-5">
      <p className="font-geist text-[12px] font-medium uppercase tracking-wide text-kadu-description">
        {label}
      </p>
      <div className="flex items-center gap-3">
        <span aria-hidden>{icon}</span>
        <span className="font-geist text-[32px] font-semibold leading-none text-kadu-text">
          {value}
        </span>
      </div>
    </div>
  );
}
