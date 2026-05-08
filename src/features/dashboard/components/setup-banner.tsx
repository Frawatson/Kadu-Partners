/**
 * Setup Banner — Figma 1080:711 / 1258:19101 top-of-dashboard card.
 *
 * Three-column layout (text + checklist + CTA) inside a `bg-[#fafafa]`
 * card. Hides itself when `percentComplete >= 100`. The checklist items
 * are rendered as the server returns them (handler-defined labels), so
 * the UI doesn't need to know the underlying setupProgress field set.
 */

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SetupItem } from "@/mocks/handlers/dashboard";

interface SetupBannerProps {
  /** 0–100. The banner returns null when this hits 100. */
  percentComplete: number;
  items: readonly SetupItem[];
  onCompleteSetup: () => void;
}

export function SetupBanner({
  percentComplete,
  items,
  onCompleteSetup,
}: SetupBannerProps) {
  if (percentComplete >= 100) return null;

  // Clamp into [0, 100] in case a server bug returns out-of-range values.
  const safePercent = Math.max(0, Math.min(100, percentComplete));

  return (
    <section
      aria-labelledby="setup-banner-heading"
      className="rounded-[8px] bg-[#fafafa] px-6 pb-4 pt-6"
    >
      <div className="flex items-center gap-2">
        {/* Left: text + progress */}
        <div className="flex flex-1 flex-col gap-2">
          <h2
            id="setup-banner-heading"
            className="font-geist text-[24px] leading-[38px] text-kadu-text"
          >
            Complete your shop setup
          </h2>
          <div
            className="flex h-[30px] items-center gap-2"
            role="progressbar"
            aria-valuenow={safePercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Setup completion"
          >
            <span className="font-inter text-[20px] font-medium leading-[30px] text-[#3d3d3d]">
              {safePercent}%
            </span>
            <div className="relative h-2 w-[342px] overflow-hidden rounded-[29px] bg-[#e1e1e1]">
              <div
                className="h-full rounded-[29px] bg-[#e97007] transition-[width] duration-300"
                style={{ width: `${safePercent}%` }}
              />
            </div>
          </div>
          <p className="max-w-[356px] font-geist text-[12px] leading-5 tracking-[-0.24px] text-kadu-description">
            Almost there! Complete the checklist to unlock all marketplace
            features and start accepting new orders.
          </p>
        </div>

        {/* Middle: checklist. The aria-label on each <li> is the
            authoritative accessible name; the visible icon + label both
            carry aria-hidden so screen readers don't announce them
            twice. */}
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex items-center gap-2"
              aria-label={`${item.label}: ${item.done ? "Completed" : "Not started"}`}
            >
              {item.done ? (
                <span
                  aria-hidden
                  className="flex size-4 items-center justify-center rounded-full bg-kadu-success"
                >
                  <Check className="size-3 text-white" strokeWidth={3} />
                </span>
              ) : (
                <span
                  aria-hidden
                  className="size-4 rounded-full border border-kadu-description"
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "w-[356px] font-geist text-[12px] leading-5 tracking-[-0.24px]",
                  item.done ? "text-kadu-text" : "text-kadu-description",
                )}
              >
                {item.label}
              </span>
            </li>
          ))}
        </ul>

        {/* Right: CTA */}
        <button
          type="button"
          onClick={onCompleteSetup}
          className="h-fit w-[170px] rounded-lg bg-kadu-navy px-3 py-2 font-geist text-[14px] font-medium tracking-[-0.42px] text-white transition-colors hover:bg-kadu-navy-dark"
        >
          Complete Setup
        </button>
      </div>
    </section>
  );
}
