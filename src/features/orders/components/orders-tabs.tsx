/**
 * Orders tab strip — Active / Picked up / Returns / Cancelled.
 *
 * The active tab is reflected in `?tab=` so deep-links and browser
 * back/forward keep the user on the right list. Tabs themselves are
 * `<button role="tab">` to keep keyboard nav predictable; the panel
 * is rendered by the parent (we just hand back the active tab id).
 */

import { useId } from "react";
import { cn } from "@/lib/utils";
import type { OrderTabFilter } from "@/types/order";

interface OrdersTabsProps {
  activeTab: OrderTabFilter;
  onChange: (tab: OrderTabFilter) => void;
}

interface TabConfig {
  id: OrderTabFilter;
  label: string;
}

const TABS: readonly TabConfig[] = [
  { id: "ACTIVE", label: "Active" },
  { id: "COMPLETED", label: "Picked up" },
  { id: "RETURNS", label: "Returns" },
  { id: "CANCELLED", label: "Cancelled" },
];

export function OrdersTabs({ activeTab, onChange }: OrdersTabsProps) {
  const tablistId = useId();

  return (
    <div
      role="tablist"
      aria-label="Orders status"
      id={tablistId}
      className="flex items-center gap-6 border-b border-[#eeeff2]"
    >
      {TABS.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`${tablistId}-panel`}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              "relative -mb-px py-3 font-geist text-[14px] font-medium transition-colors",
              isActive
                ? "text-kadu-text"
                : "text-kadu-description hover:text-kadu-text",
            )}
          >
            {tab.label}
            {isActive && (
              <span
                aria-hidden
                className="absolute inset-x-0 -bottom-px h-[2px] bg-[#e97007]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Map a raw URL parameter to a known tab — defaults to ACTIVE. */
export function parseTab(value: string | null | undefined): OrderTabFilter {
  switch (value) {
    case "ACTIVE":
    case "active":
      return "ACTIVE";
    case "COMPLETED":
    case "completed":
    case "picked-up":
      return "COMPLETED";
    case "RETURNS":
    case "returns":
      return "RETURNS";
    case "CANCELLED":
    case "cancelled":
      return "CANCELLED";
    default:
      return "ACTIVE";
  }
}

/** Lower-case URL slug for a tab — kept stable for shareable links. */
export function tabToSlug(tab: OrderTabFilter): string {
  switch (tab) {
    case "ACTIVE":
      return "active";
    case "COMPLETED":
      return "picked-up";
    case "RETURNS":
      return "returns";
    case "CANCELLED":
      return "cancelled";
  }
}
