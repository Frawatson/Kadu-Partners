/**
 * TeamMemberCard — single row in the Team list.
 *
 * Avatar (initials) + name + email + role pill + status pill +
 * last-active. Owner rows lock down the role select + delete button
 * (the server enforces the same constraint via LAST_OWNER).
 *
 * For a PENDING row the name slot reads "Pending invite", last-active
 * is dashed, and Delete is labelled "Revoke" via the page-level
 * confirm dialog (this component just exposes the action callback).
 */

import { Trash2 } from "lucide-react";
import type { TeamMember, TeamRole } from "@/types/settings";
import { cn, formatDateTime, getInitials, timeAgo } from "@/lib/utils";

interface TeamMemberCardProps {
  member: TeamMember;
  /** True while a mutation against this row is pending. */
  isPending?: boolean;
  /** Called when the role select changes. Skipped for OWNER rows. */
  onRoleChange?: (role: TeamRole) => void;
  /** Called when the delete trash is clicked. */
  onDelete: () => void;
}

const ROLE_OPTIONS: ReadonlyArray<{ value: TeamRole; label: string }> = [
  { value: "OWNER", label: "Owner" },
  { value: "MANAGER", label: "Manager" },
  { value: "ACCOUNTANT", label: "Accountant" },
];

const ROLE_PILL: Record<TeamRole, string> = {
  OWNER: "bg-[#fff1d6] text-[#a35f00]",
  MANAGER: "bg-[#dde6ff] text-[#1d3fa8]",
  ACCOUNTANT: "bg-[#dcf6dc] text-[#1f7a3a]",
};

export function TeamMemberCard({
  member,
  isPending,
  onRoleChange,
  onDelete,
}: TeamMemberCardProps) {
  const isOwner = member.role === "OWNER";
  const isPendingInvite = member.status === "PENDING";
  const initials = getInitials(member.name || member.email);
  // PENDING rows never have a last-active stamp; ACTIVE rows usually do.
  const lastActive = member.lastActiveAt
    ? timeAgo(member.lastActiveAt)
    : "—";
  const lastActiveTitle = member.lastActiveAt
    ? formatDateTime(member.lastActiveAt)
    : undefined;

  // Server enforces LAST_OWNER; client mirrors it for clarity. Never
  // disable inside `disabled`-only branches — also block via the
  // event handlers below (accessibility).
  const roleSelectDisabled = isOwner || isPendingInvite || isPending;
  const deleteDisabled = isOwner || isPending;
  const deleteAriaLabel = isPendingInvite
    ? `Revoke invitation for ${member.email}`
    : `Remove ${member.name || member.email}`;
  const deleteTitle = isOwner
    ? "The shop owner can't be removed"
    : undefined;

  return (
    <article className="flex flex-wrap items-center gap-4 rounded-[8px] bg-white p-4">
      <span
        aria-hidden
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-kadu-navy/10 font-geist text-[14px] font-semibold text-kadu-navy"
      >
        {initials}
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate font-inter text-[14px] font-semibold text-kadu-text">
          {member.name || (
            <span className="italic text-kadu-description">Pending invite</span>
          )}
        </p>
        <p className="truncate font-geist text-[12px] text-kadu-description">
          {member.email}
        </p>
        <p
          className="font-geist text-[11px] text-kadu-description"
          title={lastActiveTitle}
        >
          {isPendingInvite ? "Invitation pending" : `Last active ${lastActive}`}
        </p>
      </div>

      <span
        className={cn(
          "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-geist text-[12px] font-medium",
          ROLE_PILL[member.role],
        )}
      >
        {ROLE_OPTIONS.find((o) => o.value === member.role)?.label ?? member.role}
      </span>

      <span
        className={cn(
          "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 font-geist text-[12px] font-medium",
          isPendingInvite
            ? "bg-[#fff1d6] text-[#a35f00]"
            : "bg-[#dcf6dc] text-[#1f7a3a]",
        )}
      >
        {isPendingInvite ? "Pending" : "Active"}
      </span>

      <div className="flex shrink-0 items-center gap-2">
        <label className="sr-only" htmlFor={`role-${member.id}`}>
          Role for {member.name || member.email}
        </label>
        <select
          id={`role-${member.id}`}
          value={member.role}
          onChange={(e) => {
            if (roleSelectDisabled || !onRoleChange) return;
            const next = e.target.value as TeamRole;
            if (next !== member.role) onRoleChange(next);
          }}
          disabled={roleSelectDisabled}
          className="h-9 rounded-[8px] border border-[#eeeff2] bg-white px-2 font-geist text-[12px] text-kadu-text outline-none focus:border-kadu-navy disabled:cursor-not-allowed disabled:opacity-60"
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={onDelete}
          aria-label={deleteAriaLabel}
          title={deleteTitle}
          disabled={deleteDisabled}
          className="inline-flex size-9 items-center justify-center rounded-[8px] border border-[#eeeff2] bg-white text-kadu-text transition-colors hover:bg-[#fff5f5] hover:text-[#a31818] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Trash2 aria-hidden className="size-4" />
        </button>
      </div>
    </article>
  );
}
