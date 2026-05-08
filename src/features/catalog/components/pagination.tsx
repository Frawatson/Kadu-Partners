/**
 * Pagination — Figma 1080:1099 footer ("Showing 21-40 of 237 entries"
 * + numbered pager).
 *
 * Renders nothing when total ≤ pageSize. Pages are 1-indexed. The
 * numbered pager truncates with an ellipsis when there are many pages
 * (Prev · 1 · 2 · 3 · … · 8 · 9 · 10 · Next).
 */

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaginationProps {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

const ELLIPSIS = "ellipsis";
type PageItem = number | typeof ELLIPSIS;

/**
 * Build the visible page list with at most `boundary` pages at each end
 * + a window of `siblings` around the current page. Standard truncation
 * logic — same shape as Material UI / shadcn pagination.
 */
function buildPages(current: number, totalPages: number): PageItem[] {
  const boundary = 1;
  const siblings = 1;
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const out: PageItem[] = [];
  const leftStart = 1;
  const leftEnd = boundary;
  const rightStart = totalPages - boundary + 1;
  const rightEnd = totalPages;
  const midStart = Math.max(leftEnd + 2, current - siblings);
  const midEnd = Math.min(rightStart - 2, current + siblings);

  for (let i = leftStart; i <= leftEnd; i++) out.push(i);
  if (midStart > leftEnd + 1) out.push(ELLIPSIS);
  for (let i = midStart; i <= midEnd; i++) out.push(i);
  if (midEnd < rightStart - 1) out.push(ELLIPSIS);
  for (let i = rightStart; i <= rightEnd; i++) out.push(i);
  return out;
}

export function Pagination({
  total,
  page,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0 || totalPages === 1) {
    return (
      <p className="font-geist text-[12px] text-kadu-description">
        Showing {total} of {total} {total === 1 ? "entry" : "entries"}
      </p>
    );
  }

  const startIdx = (page - 1) * pageSize + 1;
  const endIdx = Math.min(page * pageSize, total);
  const items = buildPages(page, totalPages);

  const goTo = (next: number) => {
    if (next < 1 || next > totalPages || next === page) return;
    onPageChange(next);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="font-geist text-[12px] text-kadu-description">
        Showing {startIdx}-{endIdx} of {total} entries
      </p>
      <nav
        className="inline-flex items-center gap-1"
        role="navigation"
        aria-label="Pagination"
      >
        <PageButton
          aria-label="Previous page"
          onClick={() => goTo(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft aria-hidden className="size-4" />
        </PageButton>
        {items.map((item, i) =>
          item === ELLIPSIS ? (
            <span
              key={`ellipsis-${i}`}
              aria-hidden
              className="inline-flex size-8 items-center justify-center font-geist text-[12px] text-kadu-description"
            >
              …
            </span>
          ) : (
            <PageButton
              key={item}
              aria-label={`Page ${item}`}
              aria-current={item === page ? "page" : undefined}
              onClick={() => goTo(item)}
              active={item === page}
            >
              {item}
            </PageButton>
          ),
        )}
        <PageButton
          aria-label="Next page"
          onClick={() => goTo(page + 1)}
          disabled={page >= totalPages}
        >
          <ChevronRight aria-hidden className="size-4" />
        </PageButton>
      </nav>
    </div>
  );
}

interface PageButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

function PageButton({
  active,
  className,
  children,
  ...rest
}: PageButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        "inline-flex size-8 items-center justify-center rounded-[8px]",
        "font-geist text-[12px] font-medium",
        "transition-colors",
        active
          ? "bg-kadu-navy text-white"
          : "border border-[#eeeff2] bg-white text-kadu-text hover:bg-[#f6f7f9]",
        "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-white",
        className,
      )}
    >
      {children}
    </button>
  );
}
