/**
 * RatingDistributionCard — Figma: card with header, big average +
 * star row + total on the left, and 5 distribution rows on the right.
 *
 * Distribution bars are normalised against the largest count so the
 * most-frequent rating fills the row even when totals are tiny.
 */

import { BarChart3 } from "lucide-react";
import type { ReviewSummary } from "@/types/review";
import { RatingStars } from "./rating-stars";

interface RatingDistributionCardProps {
  summary: ReviewSummary;
}

const STAR_BUCKETS: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];

export function RatingDistributionCard({ summary }: RatingDistributionCardProps) {
  const maxCount = Math.max(
    1,
    ...STAR_BUCKETS.map((star) => summary.distribution[star]),
  );

  return (
    <section
      aria-label="Rating distribution"
      className="flex flex-col gap-5 rounded-[12px] bg-white p-6"
    >
      <header className="flex items-center gap-2">
        <BarChart3 aria-hidden className="size-5 text-kadu-text" />
        <h2 className="font-inter text-[16px] font-semibold text-kadu-text">
          Rating Distribution
        </h2>
      </header>

      <div className="flex flex-col gap-6 md:flex-row md:items-center md:gap-10">
        <div className="flex flex-col items-start gap-2 md:min-w-[160px] md:items-center">
          <p className="font-geist text-[44px] font-semibold leading-none text-kadu-text">
            {summary.average.toFixed(1)}
          </p>
          <RatingStars value={summary.average} size={20} />
          <p className="font-geist text-[13px] text-kadu-description">
            {summary.total} {summary.total === 1 ? "review" : "reviews"}
          </p>
        </div>

        <ul className="flex flex-1 flex-col gap-3">
          {STAR_BUCKETS.map((star) => {
            const count = summary.distribution[star];
            const widthPct = (count / maxCount) * 100;
            return (
              <li key={star} className="flex items-center gap-3">
                <span className="min-w-[44px] font-geist text-[13px] text-kadu-text">
                  {star} star
                </span>
                <div
                  className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-[#f4f4f4]"
                  role="presentation"
                >
                  <div
                    className="h-full rounded-full bg-[#e97007] transition-[width]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <span
                  className="min-w-[28px] text-right font-geist text-[13px] tabular-nums text-kadu-description"
                  aria-label={`${count} ${count === 1 ? "review" : "reviews"} with ${star} ${star === 1 ? "star" : "stars"}`}
                >
                  {count}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
