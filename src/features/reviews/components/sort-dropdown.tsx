/**
 * SortDropdown — compact "Most Recent ▼" select for the Reviews list.
 */

import { ChevronDown } from "lucide-react";
import type { ReviewSort } from "@/types/review";

interface SortDropdownProps {
  value: ReviewSort;
  onChange: (next: ReviewSort) => void;
}

const OPTIONS: ReadonlyArray<{ value: ReviewSort; label: string }> = [
  { value: "recent", label: "Most Recent" },
  { value: "highest", label: "Highest Rated" },
  { value: "lowest", label: "Lowest Rated" },
];

export function SortDropdown({ value, onChange }: SortDropdownProps) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Sort reviews</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as ReviewSort)}
        className="h-9 appearance-none rounded-[8px] border border-[#eeeff2] bg-white pl-3 pr-9 font-geist text-[13px] font-medium text-kadu-text outline-none transition-colors hover:bg-[#f6f7f9] focus:border-kadu-navy"
      >
        {OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2 size-4 text-kadu-description"
      />
    </label>
  );
}
