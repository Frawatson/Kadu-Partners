/**
 * Business Hours — interactive day-by-day schedule.
 *
 * Each row has a switch (open / closed) and, when open, two `<input
 * type="time">` chips for the open/close times. Every change PATCHes
 * /stores/:id { hours } and updates the location store optimistically.
 *
 * Toggling a previously-closed day to open seeds default times
 * (09:00 → 17:00) so the chips have something to display before the
 * user picks specifics.
 */

import { Clock } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useLocationStore } from "@/stores/location.store";
import type { AppError } from "@/types/api";
import type { DaySchedule, ShopLocation } from "@/types/partner";
import { SectionCard } from "./section-card";

const DAY_ORDER: readonly DaySchedule["day"][] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
];

const DAY_LABELS: Record<DaySchedule["day"], string> = {
  SUN: "Sunday",
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
};

const DEFAULT_OPEN_TIME = "09:00";
const DEFAULT_CLOSE_TIME = "17:00";

interface BusinessHoursCardProps {
  store: ShopLocation;
}

/**
 * Build a complete 7-day schedule from a (possibly sparse) `store.hours`
 * array — required because PATCH /stores/:id replaces the whole array
 * and we need to preserve days that weren't touched.
 */
function fullWeek(hours: readonly DaySchedule[]): DaySchedule[] {
  const byDay = new Map(hours.map((h) => [h.day, h]));
  return DAY_ORDER.map(
    (day) => byDay.get(day) ?? { day, open: false },
  );
}

export function BusinessHoursCard({ store }: BusinessHoursCardProps) {
  const queryClient = useQueryClient();
  const updateLocation = useLocationStore((s) => s.updateLocation);
  const week = fullWeek(store.hours);

  const mutation = useMutation({
    mutationFn: async (next: DaySchedule[]) => {
      // Optimistic update — both this card and the rest of the page
      // read store.hours from the location store, so the chips and
      // toggles flip immediately.
      updateLocation(store.id, { hours: next });
      const res = await apiClient.patch<ShopLocation>(`/stores/${store.id}`, {
        hours: next,
      });
      return res.data;
    },
    onSuccess: (updated) => {
      updateLocation(store.id, { hours: updated.hours });
      queryClient
        .invalidateQueries({ queryKey: ["store", store.id] })
        .catch(() => {
          /* invalidation is best-effort */
        });
    },
    onError: (err: AppError) => {
      // Roll back to whatever the store had before the optimistic write.
      updateLocation(store.id, { hours: store.hours });
      console.error("[shop-profile] hours save failed:", err.message);
    },
  });

  const replaceDay = (day: DaySchedule["day"], next: DaySchedule) => {
    const updated = week.map((d) => (d.day === day ? next : d));
    mutation.mutate(updated);
  };

  const handleToggle = (entry: DaySchedule) => {
    if (entry.open) {
      replaceDay(entry.day, { day: entry.day, open: false });
    } else {
      replaceDay(entry.day, {
        day: entry.day,
        open: true,
        openTime: entry.openTime ?? DEFAULT_OPEN_TIME,
        closeTime: entry.closeTime ?? DEFAULT_CLOSE_TIME,
      });
    }
  };

  const handleTimeChange = (
    entry: DaySchedule,
    which: "openTime" | "closeTime",
    value: string,
  ) => {
    if (!entry.open) return;
    replaceDay(entry.day, { ...entry, [which]: value });
  };

  return (
    <SectionCard title="Business Hours" icon={<Clock className="size-6" />}>
      <div className="flex flex-col gap-4 py-2">
        {week.map((entry) => (
          <DayRow
            key={entry.day}
            entry={entry}
            disabled={mutation.isPending}
            onToggle={() => handleToggle(entry)}
            onTimeChange={(which, value) =>
              handleTimeChange(entry, which, value)
            }
          />
        ))}
      </div>
    </SectionCard>
  );
}

interface DayRowProps {
  entry: DaySchedule;
  disabled: boolean;
  onToggle: () => void;
  onTimeChange: (which: "openTime" | "closeTime", value: string) => void;
}

function DayRow({ entry, disabled, onToggle, onTimeChange }: DayRowProps) {
  const dayLabel = DAY_LABELS[entry.day];

  return (
    <div className="flex flex-wrap items-center gap-x-12 gap-y-3">
      <div className="flex w-[226px] items-center">
        <span className="w-[120px] font-satoshi text-[14px] font-medium text-kadu-navy">
          {dayLabel}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={entry.open}
            aria-label={`${dayLabel} — currently ${entry.open ? "open" : "closed"}`}
            disabled={disabled}
            onClick={onToggle}
            className={cn(
              "relative inline-block h-[23px] w-[38px] rounded-full transition-colors",
              entry.open ? "bg-[#e97007]" : "bg-[#d4d6d9]",
              disabled && "cursor-not-allowed opacity-70",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "absolute top-[3px] block size-[17px] rounded-full bg-white transition-all",
                entry.open ? "left-[18px]" : "left-[3px]",
              )}
            />
          </button>
          <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
            {entry.open ? "Open" : "Closed"}
          </span>
        </div>
      </div>

      {entry.open && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <TimeInput
            label={`${dayLabel} opening time`}
            value={entry.openTime ?? DEFAULT_OPEN_TIME}
            disabled={disabled}
            onChange={(v) => onTimeChange("openTime", v)}
          />
          <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
            To
          </span>
          <TimeInput
            label={`${dayLabel} closing time`}
            value={entry.closeTime ?? DEFAULT_CLOSE_TIME}
            disabled={disabled}
            onChange={(v) => onTimeChange("closeTime", v)}
          />
        </div>
      )}
    </div>
  );
}

interface TimeInputProps {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (next: string) => void;
}

function TimeInput({ label, value, disabled, onChange }: TimeInputProps) {
  return (
    <input
      type="time"
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => {
        const next = e.target.value;
        // Browsers can fire onChange with "" while the user is mid-edit
        // — ignore those so we don't PATCH a half-typed value.
        if (next.length === 0) return;
        if (next === value) return;
        onChange(next);
      }}
      className={cn(
        "h-[48px] rounded-[8px] border-2 border-[#eeeff2] bg-white px-3",
        "font-inter text-[16px] text-kadu-text outline-none",
        "transition-colors focus:border-kadu-navy",
        disabled && "cursor-not-allowed opacity-70",
      )}
    />
  );
}
