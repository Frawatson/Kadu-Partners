/**
 * ReviewTabs — sentiment tab strip from the Figma. Replaces the
 * legacy rating dropdown.
 *
 *   All · Positive · Neutral · Negative · Not replied (count)
 *
 * The "Not replied" tab shows the unreplied count as an amber badge
 * so partners see at a glance how much triage is queued.
 */

import { cn } from "@/lib/utils";
import type { ReviewFilter } from "@/types/review";

interface ReviewTabsProps {
  value: ReviewFilter;
  onChange: (next: ReviewFilter) => void;
  /** Count of un-replied reviews — drives the "Not replied" badge. */
  unrepliedCount: number;
}

interface TabSpec {
  value: ReviewFilter;
  label: string;
}

const TABS: readonly TabSpec[] = [
  { value: "all", label: "All" },
  { value: "positive", label: "Positive" },
  { value: "neutral", label: "Neutral" },
  { value: "negative", label: "Negative" },
  { value: "not-replied", label: "Not replied" },
];

export function ReviewTabs({ value, onChange, unrepliedCount }: ReviewTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter reviews"
      className="flex flex-wrap items-center gap-1 border-b border-[#eeeff2]"
    >
      {TABS.map((tab) => {
        const active = tab.value === value;
        const showBadge = tab.value === "not-replied" && unrepliedCount > 0;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative inline-flex items-center gap-2 px-3 py-2 font-geist text-[14px] font-medium transition-colors",
              "border-b-2",
              active
                ? "border-kadu-navy text-kadu-text"
                : "border-transparent text-kadu-description hover:text-kadu-text",
            )}
          >
            {tab.label}
            {showBadge && (
              <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-[#fff1d6] px-1.5 font-geist text-[11px] font-semibold text-[#a35f00]">
                {unrepliedCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
