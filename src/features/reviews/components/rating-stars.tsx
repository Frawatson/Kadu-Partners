/**
 * RatingStars — small filled/empty star row.
 *
 * Renders 5 stars; the first `Math.round(value)` are filled. Used by
 * the aggregate summary card and each review row. Includes an SR-only
 * label so screen readers don't spam "decorative" 5 times.
 */

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  /** 0–5; values outside the range are clamped. */
  value: number;
  /** Star pixel size. Default 16 (`size-4`). */
  size?: number;
  className?: string;
}

const TOTAL = 5;

export function RatingStars({ value, size = 16, className }: RatingStarsProps) {
  const clamped = Math.max(0, Math.min(TOTAL, value));
  const filled = Math.round(clamped);
  return (
    <div className={cn("inline-flex items-center gap-0.5", className)}>
      <span className="sr-only">{`${clamped.toFixed(1)} out of ${TOTAL} stars`}</span>
      {Array.from({ length: TOTAL }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          // `lucide-react` accepts a number or a `size-*` token via className.
          // Use the prop so tests + storybook get a stable visual size.
          width={size}
          height={size}
          className={
            i < filled
              ? "fill-[#f5b400] text-[#f5b400]"
              : "fill-transparent text-[#d1d5db]"
          }
        />
      ))}
    </div>
  );
}
