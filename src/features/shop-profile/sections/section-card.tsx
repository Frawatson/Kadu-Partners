/**
 * SectionCard — shared shell for the Shop Profile sections.
 *
 * Each section in the design (Frame 1080:1876) has the same skeleton:
 * leading icon + title on the left, an "Edit Info" button on the right,
 * and a content area below. Hours has no Edit button; Photos uses an
 * "Upload Photo" button instead — both are handled by leaving the
 * `action` prop empty / passing custom JSX.
 */

import { Edit2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SectionCardProps {
  title: string;
  icon: ReactNode;
  /** When provided, renders as the default "Edit Info" button. */
  onEdit?: () => void;
  editLabel?: string;
  /** Custom right-side action node (overrides onEdit). */
  action?: ReactNode;
  isEditing?: boolean;
  children: ReactNode;
  className?: string;
}

export function SectionCard({
  title,
  icon,
  onEdit,
  editLabel = "Edit Info",
  action,
  isEditing,
  children,
  className,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        "flex w-full flex-col gap-4 rounded-[8px] bg-white px-6 py-4",
        className,
      )}
    >
      <header className="flex h-8 items-center gap-2">
        <span aria-hidden className="flex size-6 items-center justify-center text-kadu-text">
          {icon}
        </span>
        <h2 className="flex-1 font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
          {title}
        </h2>
        {action ??
          (onEdit && !isEditing && (
            <button
              type="button"
              onClick={onEdit}
              className="flex h-8 items-center gap-2 rounded-[8px] border border-[#eeeff2] bg-white px-2 py-1.5 font-inter text-[14px] font-medium tracking-[-0.42px] text-[#141b34] transition-colors hover:bg-[#f6f7f9]"
            >
              <Edit2 aria-hidden className="size-4" />
              {editLabel}
            </button>
          ))}
      </header>
      {children}
    </section>
  );
}

interface FieldRowProps {
  label: string;
  icon: ReactNode;
  /** The value to render. Empty/undefined falls back to a muted dash. */
  value?: ReactNode;
  /** Right-aligned adornment (e.g. verified-email checkmark). */
  trailing?: ReactNode;
}

export function FieldRow({ label, icon, value, trailing }: FieldRowProps) {
  const isEmpty =
    value === undefined ||
    value === null ||
    (typeof value === "string" && value.trim().length === 0);

  return (
    <div className="flex h-[30px] items-center gap-10 rounded-[8px]">
      <div className="flex w-[100px] shrink-0 items-center gap-1.5">
        <span aria-hidden className="flex size-6 items-center justify-center text-kadu-gray">
          {icon}
        </span>
        <span className="font-inter text-[14px] font-medium tracking-[-0.42px] text-kadu-gray">
          {label}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <span
          className={cn(
            "truncate font-inter text-[14px] font-medium leading-[30px]",
            isEmpty ? "text-kadu-description italic" : "text-kadu-text",
          )}
        >
          {isEmpty ? "—" : value}
        </span>
        {trailing}
      </div>
    </div>
  );
}
