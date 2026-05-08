/**
 * RatingFilter — small `<select>` bound to the URL `?rating=` param.
 *
 * "All ratings" submits an empty value (the page strips empty params
 * from the URL so back/forward stays clean).
 */

import type { ReviewRating } from "@/types/review";

export type RatingFilterValue = "all" | ReviewRating;

interface RatingFilterProps {
  value: RatingFilterValue;
  onChange: (next: RatingFilterValue) => void;
}

export function RatingFilter({ value, onChange }: RatingFilterProps) {
  return (
    <label className="flex items-center gap-2">
      <span className="font-geist text-[13px] text-kadu-description">Filter:</span>
      <select
        value={value === "all" ? "" : String(value)}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") {
            onChange("all");
            return;
          }
          const n = Number(raw);
          if (n >= 1 && n <= 5 && Number.isInteger(n)) {
            onChange(n as ReviewRating);
          }
        }}
        aria-label="Filter reviews by rating"
        className="h-9 rounded-[8px] border border-[#eeeff2] bg-white px-3 font-geist text-[13px] text-kadu-text outline-none focus:border-kadu-navy"
      >
        <option value="">All ratings</option>
        <option value="5">5 stars</option>
        <option value="4">4 stars</option>
        <option value="3">3 stars</option>
        <option value="2">2 stars</option>
        <option value="1">1 star</option>
      </select>
    </label>
  );
}
