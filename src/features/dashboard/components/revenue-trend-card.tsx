/**
 * Revenue Trend card — Figma 1080:711 left column of the chart row.
 *
 * Header + range toggle (7d / 30d) + total ($-formatted) + line chart.
 * Empty `points` swaps the chart for a centred <EmptyState>.
 *
 * NOTE(phase-4+): the range toggle is currently local state only —
 * the backend always returns 7-day data in PR-3c. When the backend
 * supports `?range=30d`, lift the state up and pass to the query.
 */

import { CircleDollarSign } from "lucide-react";
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import type { RevenuePoint, RevenueRange } from "@/mocks/handlers/dashboard";

/** Subset of Recharts' tooltip props we actually use — the library's own
 * `TooltipProps` generic doesn't expose `payload` in this major version. */
interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ value?: number | string | undefined }>;
}

interface RevenueTrendCardProps {
  range: RevenueRange;
  points: readonly RevenuePoint[];
  onRangeChange: (range: RevenueRange) => void;
}

const RANGE_OPTIONS: readonly { value: RevenueRange; label: string }[] = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
];

const RANGE_SUB_LABEL: Record<RevenueRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
};

function formatXTick(date: string): string {
  return new Date(date).toLocaleDateString("en-US", { weekday: "short" });
}

function formatYTick(cents: number): string {
  const dollars = cents / 100;
  if (dollars >= 1000) return `$${Math.round(dollars / 1000)}K`;
  return `$${Math.round(dollars)}`;
}

function ChartTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const value = payload[0].value;
  if (typeof value !== "number") return null;
  return (
    <div className="rounded-md bg-kadu-text px-2 py-1 font-geist text-[12px] text-white shadow-md">
      {formatCents(value)}
    </div>
  );
}

export function RevenueTrendCard({
  range,
  points,
  onRangeChange,
}: RevenueTrendCardProps) {
  const total = points.reduce((sum, p) => sum + p.value, 0);
  const isEmpty = points.length === 0;

  return (
    <section className="flex flex-1 flex-col gap-4">
      <header className="flex h-8 items-center justify-between">
        <div className="flex items-center gap-2">
          <CircleDollarSign
            aria-hidden
            className="size-6 shrink-0 text-kadu-text"
          />
          <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
            Revenue Trend
          </h2>
        </div>
        <div className="flex gap-1" role="group" aria-label="Revenue range">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onRangeChange(opt.value)}
                className={cn(
                  "rounded-full px-3 py-1 font-geist text-[12px] font-medium transition-colors",
                  active
                    ? "border border-kadu-navy text-kadu-text"
                    : "border border-transparent text-kadu-description hover:text-kadu-text",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </header>

      <div className="flex h-[386px] flex-col rounded-[8px] bg-[#fafafa] p-6">
        {isEmpty ? (
          <div className="flex flex-1 items-center justify-center">
            <EmptyState
              title="No Revenue Trends!"
              description="Stay tuned for updates on revenue trends and any overdue tasks that may affect our finances."
            />
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <p
                className="font-inter text-[32px] leading-[38px] text-kadu-text"
                aria-label={`Total revenue ${formatCents(total)}`}
              >
                {formatCents(total)}
              </p>
              <p className="font-geist text-[12px] leading-5 tracking-[-0.24px] text-kadu-description">
                {RANGE_SUB_LABEL[range]}
              </p>
            </div>
            <div className="mt-4 flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={[...points]}
                  margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
                >
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatXTick}
                    stroke="#7a7a7a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={formatYTick}
                    stroke="#7a7a7a"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={48}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ stroke: "#01132b", strokeDasharray: "3 3" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    stroke="#01132b"
                    strokeWidth={2}
                    dot={{ fill: "#01132b", r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
