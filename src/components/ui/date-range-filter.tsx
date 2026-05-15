/**
 * DateRangeFilter — a "From / To" pair of native date inputs in a
 * toolbar-friendly button shell. Used by the Orders, Wallet and other
 * pages that need to scope a list by createdAt.
 *
 * Values are ISO date strings ("YYYY-MM-DD") or empty for "no bound".
 * The parent owns persistence (typically URL params); this component
 * only renders + emits change events.
 */

import { Calendar, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface DateRangeFilterProps {
  from: string;
  to: string;
  onChange: (next: { from: string; to: string }) => void;
}

export function DateRangeFilter({ from, to, onChange }: DateRangeFilterProps) {
  const [open, setOpen] = useState(false);
  const fromId = useId();
  const toId = useId();
  const popRef = useRef<HTMLDivElement>(null);

  const hasValue = from.length > 0 || to.length > 0;
  const summary = formatSummary(from, to);

  const close = () => setOpen(false);
  const clear = () => {
    onChange({ from: "", to: "" });
    close();
  };

  return (
    <div
      className="relative"
      onBlur={(e) => {
        // Close when focus leaves the popover entirely.
        if (
          popRef.current &&
          !popRef.current.contains(e.relatedTarget as Node | null)
        ) {
          close();
        }
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "inline-flex items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-3 py-2",
          "font-geist text-[12px] font-medium text-kadu-text",
          "transition-colors hover:bg-[#f6f7f9]",
          hasValue && "border-kadu-navy text-kadu-navy",
        )}
      >
        <Calendar aria-hidden className="size-4" />
        <span className="whitespace-nowrap">{summary}</span>
        {hasValue && (
          <span
            role="button"
            aria-label="Clear date range"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation();
              clear();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                clear();
              }
            }}
            className="ml-1 inline-flex size-4 items-center justify-center rounded-full hover:bg-[#eeeff2]"
          >
            <X aria-hidden className="size-3" />
          </span>
        )}
      </button>

      {open && (
        <div
          ref={popRef}
          role="dialog"
          aria-label="Date range"
          className={cn(
            "absolute right-0 z-10 mt-2 flex flex-col gap-3 rounded-[8px] border border-[#eeeff2] bg-white p-4",
            "shadow-[0_8px_24px_rgba(20,27,52,0.08)]",
            "min-w-[260px]",
          )}
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor={fromId}
              className="font-geist text-[12px] font-medium text-kadu-text"
            >
              From
            </label>
            <input
              id={fromId}
              type="date"
              value={from}
              max={to || undefined}
              onChange={(e) => onChange({ from: e.target.value, to })}
              className={inputCls}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor={toId}
              className="font-geist text-[12px] font-medium text-kadu-text"
            >
              To
            </label>
            <input
              id={toId}
              type="date"
              value={to}
              min={from || undefined}
              onChange={(e) => onChange({ from, to: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={clear}
              disabled={!hasValue}
              className="font-geist text-[12px] font-medium text-kadu-description hover:text-kadu-text disabled:opacity-40"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded-[6px] bg-kadu-navy px-3 py-1 font-geist text-[12px] font-medium text-white hover:bg-kadu-navy-dark"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = cn(
  "w-full rounded-[6px] border border-[#eeeff2] bg-white px-2 py-1.5",
  "font-geist text-[13px] text-kadu-text outline-none",
  "focus:border-kadu-navy",
);

function formatSummary(from: string, to: string): string {
  if (!from && !to) return "Date range";
  const fmt = (iso: string) => {
    if (!iso) return "—";
    const d = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };
  return `${fmt(from)} – ${fmt(to)}`;
}
