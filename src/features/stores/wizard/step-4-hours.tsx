/**
 * Wizard Step 4 — Hours. Figma 1383:14023.
 *
 * 7-row grid (Sun–Sat per the design's order). Each row: day name (120px)
 * + Open/Closed toggle + start/end pickers when open. Closed rows hide
 * the pickers entirely.
 *
 * Time pickers use native `<input type="time">` because the native UI
 * already meets the design's "click → choose time" affordance, and it
 * gives us free a11y + keyboard + locale handling. The visual frame
 * (white card, 2px border, rounded-[8px]) is preserved.
 *
 * NOTE(phase-plan): split shifts (Monday's 2 slots in the design) are
 * deferred — single open/close per day for now.
 */

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WIZARD_DAYS,
  buildDefaultHours,
  type WizardDay,
  type WizardHours,
  useWizard,
} from "./wizard-context";

const DAY_LABELS: Record<WizardDay, string> = {
  SUN: "Sunday",
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
};

export function Step4HoursPage() {
  const { data, update } = useWizard();

  // Defaults are seeded by WizardProvider on first session-storage read
  // (Mon–Fri 9–5, weekends closed). Falling back here keeps render safe
  // if the stored payload was somehow truncated.
  const hours = data.hours ?? buildDefaultHours();

  const setDay = (day: WizardDay, patch: Partial<WizardHours[WizardDay]>) => {
    const next: WizardHours = {
      ...hours,
      [day]: { ...hours[day], ...patch },
    };
    update({ hours: next });
  };

  return (
    <div className="rounded-[16px] bg-kadu-white p-6">
      <div className="flex flex-col gap-4 py-2">
        {WIZARD_DAYS.map((day) => (
          <DayRow
            key={day}
            day={day}
            entry={hours[day]}
            onToggle={(open) =>
              setDay(day, {
                open,
                // Re-seed defaults when re-opening a previously closed day.
                openTime: open
                  ? hours[day].openTime ?? "09:00"
                  : hours[day].openTime,
                closeTime: open
                  ? hours[day].closeTime ?? "17:00"
                  : hours[day].closeTime,
              })
            }
            onTimeChange={(field, value) => setDay(day, { [field]: value })}
          />
        ))}
      </div>
    </div>
  );
}

interface DayRowProps {
  day: WizardDay;
  entry: WizardHours[WizardDay];
  onToggle: (open: boolean) => void;
  onTimeChange: (field: "openTime" | "closeTime", value: string) => void;
}

function DayRow({ day, entry, onToggle, onTimeChange }: DayRowProps) {
  const dayLabel = DAY_LABELS[day];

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
            aria-label={`${dayLabel} ${entry.open ? "open" : "closed"}`}
            onClick={() => onToggle(!entry.open)}
            className={cn(
              "relative h-[23px] w-[38px] rounded-full transition-colors",
              entry.open ? "bg-[#e97007]" : "bg-[#d4d6d9]",
            )}
          >
            <span
              className={cn(
                "absolute top-[3px] block size-[17px] rounded-full bg-white transition-all",
                entry.open ? "left-[18px]" : "left-[3px]",
              )}
            />
          </button>
          <span
            aria-hidden
            className="font-satoshi text-[14px] font-medium text-kadu-navy"
          >
            {entry.open ? "Open" : "Closed"}
          </span>
        </div>
      </div>

      {entry.open && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <TimePicker
            id={`hours-${day}-open`}
            label={`${dayLabel} opens at`}
            value={entry.openTime ?? ""}
            onChange={(v) => onTimeChange("openTime", v)}
          />
          <span className="font-satoshi text-[14px] font-medium text-kadu-navy">
            To
          </span>
          <TimePicker
            id={`hours-${day}-close`}
            label={`${dayLabel} closes at`}
            value={entry.closeTime ?? ""}
            onChange={(v) => onTimeChange("closeTime", v)}
          />
        </div>
      )}
    </div>
  );
}

interface TimePickerProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function TimePicker({ id, label, value, onChange }: TimePickerProps) {
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "h-[48px] w-[124px] rounded-[8px] border-2 border-[#eeeff2] bg-white",
          "px-4 pr-10 font-inter text-[16px] text-[#7a7a7a] outline-none",
          "focus:border-kadu-navy",
        )}
      />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-[#7a7a7a]"
      />
    </div>
  );
}
