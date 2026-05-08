/**
 * StockStatusBadge — Active / Low / Out pastel pill for catalog rows.
 *
 * Maps the `StockStatus` enum to the design's short labels + colour pair
 * (Figma 1080:1099 STOCK STATUS column). Kept separate from the order
 * `StatusBadge` because the label vocabulary differs.
 */

import { CheckCircle2, MinusCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { StockStatus } from "@/types/catalog";

interface StockStatusBadgeProps {
  status: StockStatus;
  className?: string;
}

interface BadgeStyle {
  label: string;
  /** Tailwind classes for bg + text colour. */
  classes: string;
  Icon: typeof CheckCircle2;
}

const STYLE_MAP: Record<StockStatus, BadgeStyle> = {
  IN_STOCK: {
    label: "Active",
    classes: "bg-[#dcf6dc] text-[#1f7a3a]",
    Icon: CheckCircle2,
  },
  LOW_STOCK: {
    label: "Low",
    classes: "bg-[#fff1d6] text-[#a06a04]",
    Icon: MinusCircle,
  },
  OUT_OF_STOCK: {
    label: "Out",
    classes: "bg-[#fde3e3] text-[#a31818]",
    Icon: XCircle,
  },
};

export function StockStatusBadge({ status, className }: StockStatusBadgeProps) {
  const { label, classes, Icon } = STYLE_MAP[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5",
        "font-geist text-[12px] font-medium tracking-[-0.24px]",
        classes,
        className,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {label}
    </span>
  );
}
