/**
 * ReviewSummaryCard — aggregate header.
 *
 * Left side: average rating (large) + star row + total count.
 * Right side: 5 distribution rows (`★ count ▮▮▮▮▮▮▮▮ 23`).
 *
 * Distribution bar widths are normalised against the largest count so
 * the most-frequent rating fills the row even when totals are tiny.
 * Falls back to all-empty bars when there are zero reviews.
 */

import type { ReviewSummary } from "@/types/review";
import { RatingStars } from "./rating-stars";

interface ReviewSummaryCardProps {
  summary: ReviewSummary;
}

const STAR_BUCKETS: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];

export function ReviewSummaryCard({ summary }: ReviewSummaryCardProps) {
  const maxCount = Math.max(
    1,
    ...STAR_BUCKETS.map((star) => summary.distribution[star]),
  );

  return (
    <section
      aria-label="Rating summary"
      className="flex flex-col gap-6 rounded-[8px] bg-white p-6 md:flex-row md:items-stretch md:gap-10"
    >
      <div className="flex flex-col items-start gap-2 md:min-w-[180px] md:items-center md:justify-center md:text-center">
        <p className="font-geist text-[40px] font-semibold leading-none text-kadu-text">
          {summary.average.toFixed(1)}
        </p>
        <RatingStars value={summary.average} size={20} />
        <p className="font-geist text-[13px] text-kadu-description">
          {summary.total} {summary.total === 1 ? "review" : "reviews"}
        </p>
      </div>

      <div className="hidden w-px bg-[#eeeff2] md:block" aria-hidden />

      <ul className="flex flex-1 flex-col gap-2">
        {STAR_BUCKETS.map((star) => {
          const count = summary.distribution[star];
          const widthPct = (count / maxCount) * 100;
          return (
            <li key={star} className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 font-geist text-[13px] text-kadu-text">
                {star}
                <span aria-hidden className="text-[#f5b400]">
                  ★
                </span>
              </span>
              <div
                className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#f4f4f4]"
                role="presentation"
              >
                <div
                  className="h-full rounded-full bg-[#f5b400] transition-[width]"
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
    </section>
  );
}
