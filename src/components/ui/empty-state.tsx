/**
 * Empty State — illustration + title + description.
 *
 * Used inside the dashboard's "No Revenue Trends!" / "No Alerts!" /
 * "No Orders!" placeholder cards (Figma 1258:19101). Default icon is a
 * lucide `Palmtree` until the designer's "Beach" SVG export lands.
 */

import type { ReactNode } from "react";
import { Palmtree } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description: string;
  /** 48×48 icon. Defaults to a lucide Palmtree. */
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-4 text-center",
        className,
      )}
      role="status"
    >
      <div aria-hidden className="text-kadu-description">
        {icon ?? <Palmtree className="size-12" />}
      </div>
      <div className="flex max-w-[367px] flex-col gap-2.5">
        <p className="font-inter text-[16px] font-medium leading-tight text-kadu-text">
          {title}
        </p>
        <p className="font-inter text-[14px] leading-5 text-kadu-description">
          {description}
        </p>
      </div>
    </div>
  );
}
