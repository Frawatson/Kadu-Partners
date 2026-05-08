/**
 * Business Hours — read-only schedule. Renders the design's interactive
 * grid layout (toggles + time chips) but inert: editing happens via the
 * Add Store wizard's Step 4. A future PR can extract the wizard's grid
 * into a shared component and re-enable in-place editing here.
 *
 * The design has no "Edit Info" button on this section, matching the
 * read-only treatment.
 */

import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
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

interface BusinessHoursCardProps {
  store: ShopLocation;
}

function formatTime(value: string | undefined): string {
  if (!value) return "—";
  const [hh, mm] = value.split(":");
  const hourNum = Number(hh);
  if (!Number.isFinite(hourNum)) return value;
  const period = hourNum >= 12 ? "PM" : "AM";
  const displayHour = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${displayHour}:${mm ?? "00"} ${period}`;
}

export function BusinessHoursCard({ store }: BusinessHoursCardProps) {
  const byDay = new Map(store.hours.map((h) => [h.day, h]));

  return (
    <SectionCard
      title="Business Hours"
      icon={<Clock className="size-6" />}
    >
      <div className="flex flex-col gap-4 py-2">
        {DAY_ORDER.map((day) => {
          const entry = byDay.get(day) ?? { day, open: false };
          return <DayRow key={day} entry={entry} />;
        })}
      </div>
    </SectionCard>
  );
}

interface DayRowProps {
  entry: DaySchedule;
}

function DayRow({ entry }: DayRowProps) {
  const dayLabel = DAY_LABELS[entry.day];

  return (
    <div className="flex flex-wrap items-center gap-x-12 gap-y-3">
      <div className="flex w-[226px] items-center">
        <span className="w-[120px] font-satoshi text-[14px] font-medium text-kadu-navy">
          {dayLabel}
        </span>
        <div className="flex items-center gap-2">
          <span
            aria-hidden
            className={cn(
              "relative inline-block h-[23px] w-[38px] rounded-full",
              entry.open ? "bg-[#e97007]" : "bg-[#d4d6d9]",
            )}
          >
            <span
              className={cn(
                "absolute top-[3px] block size-[17px] rounded-full bg-white",
                entry.open ? "left-[18px]" : "left-[3px]",
              )}
            />
          </span>
          <span
            className="font-satoshi text-[14px] font-medium text-kadu-navy"
            aria-label={`${dayLabel} ${entry.open ? "open" : "closed"}`}
          >
            {entry.open ? "Open" : "Closed"}
          </span>
        </div>
      </div>

      {entry.open && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <TimeChip>{formatTime(entry.openTime)}</TimeChip>
          <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
            To
          </span>
          <TimeChip>{formatTime(entry.closeTime)}</TimeChip>
        </div>
      )}
    </div>
  );
}

function TimeChip({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-[48px] items-center rounded-[8px] border-2 border-[#eeeff2] bg-white px-4 font-inter text-[16px] text-[#7a7a7a]">
      {children}
    </span>
  );
}
