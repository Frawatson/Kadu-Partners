/**
 * KPI Card — Figma 1080:711 KPI grid cell.
 *
 * Outer card: `bg-[#fafafa]` with a 4px inset, rounded-[8px], flex-1 so a
 * row of four cards sits at equal widths. Inside: an icon + uppercase
 * title bar on top, then a white inset card with the 32px number and a
 * sub-label. Sub-label tone controls the colour (muted gray, positive
 * green, warning orange).
 */

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type KpiSubLabelTone = "muted" | "positive" | "warning";

interface KpiCardProps {
  icon: LucideIcon;
  title: string;
  value: string;
  subLabel?: string;
  subLabelTone?: KpiSubLabelTone;
}

const SUB_LABEL_CLASSES: Record<KpiSubLabelTone, string> = {
  muted: "text-kadu-description",
  positive: "text-kadu-success",
  warning: "text-[#e97007]",
};

export function KpiCard({
  icon: Icon,
  title,
  value,
  subLabel,
  subLabelTone = "muted",
}: KpiCardProps) {
  return (
    <div className="flex flex-1 flex-col gap-2 rounded-[8px] bg-[#fafafa] p-1">
      <div className="flex items-center gap-2 px-2">
        <Icon
          className="size-4 shrink-0 text-kadu-description"
          aria-hidden
        />
        <p className="font-geist text-[12px] font-medium uppercase leading-5 tracking-[-0.24px] text-kadu-description">
          {title}
        </p>
      </div>
      <div className="flex w-full flex-col items-start gap-2 rounded-[8px] bg-white px-6 pb-4 pt-6">
        <p className="font-inter text-[32px] leading-[38px] text-kadu-text">
          {value}
        </p>
        {subLabel && (
          <p
            className={cn(
              "w-full font-geist text-[12px] font-medium leading-5 tracking-[-0.24px]",
              SUB_LABEL_CLASSES[subLabelTone],
            )}
          >
            {subLabel}
          </p>
        )}
      </div>
    </div>
  );
}
