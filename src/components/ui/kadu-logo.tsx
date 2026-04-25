/**
 * KaduLogo — Kadû brand mark for auth screens.
 * Matches the icon shown in Figma login design (round icon + title + subtitle).
 */

import { cn } from "@/lib/utils";

interface KaduLogoProps {
  /** Icon size in px (default 96). */
  size?: number;
  /** Title text (default "Partner Log In"). */
  title?: string;
  /** Optional subtitle node. */
  subtitle?: React.ReactNode;
  className?: string;
}

export function KaduLogo({
  size = 96,
  title = "Partner Log In",
  subtitle,
  className,
}: KaduLogoProps) {
  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        width={size}
        height={size}
        className="rounded-2xl object-contain"
        style={{ width: size, height: size }}
      />
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="font-geist text-[26px] font-bold leading-tight text-kadu-navy">
          {title}
        </h1>
        {subtitle && (
          <p className="font-satoshi text-[14px] leading-5 text-kadu-gray">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
