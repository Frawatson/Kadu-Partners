/**
 * Invite Team Member dialog — Figma 1592:10189.
 *
 * Two steps inside one KaduDialog:
 *   step 1 — form: email + role select (Manager / Accountant) +
 *            Cancel + Send invite.
 *   step 2 — success card showing the invitation URL with a copy
 *            button. The partner can hand-deliver the link until
 *            email delivery is wired (flagged in phase-9-settings.md
 *            Risks #9).
 *
 * The dialog owns local form state. Parent owns the mutation; on
 * success, parent passes the resulting `invitation` to step 2 via the
 * `successInvitation` prop. While the parent is in-flight, the form
 * shows a Saving spinner.
 */

import { Check, Copy, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import type { Invitation, TeamRole } from "@/types/settings";
import { cn } from "@/lib/utils";

const INVITABLE_ROLES: ReadonlyArray<{ value: TeamRole; label: string }> = [
  { value: "MANAGER", label: "Manager" },
  { value: "ACCOUNTANT", label: "Accountant" },
];

export interface InvitePayload {
  email: string;
  role: TeamRole;
}

interface InviteTeamMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  errorMessage?: string;
  /** Set by the parent on POST success — drives the swap to step 2. */
  successInvitation?: Invitation | null;
  onSubmit: (payload: InvitePayload) => void;
}

export function InviteTeamMemberDialog({
  open,
  onOpenChange,
  isPending,
  errorMessage,
  successInvitation,
  onSubmit,
}: InviteTeamMemberDialogProps) {
  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="md">
        <Body
          // Re-key on each open so successive open/close cycles always
          // start on the form with empty fields.
          key={open ? "open" : "closed"}
          isPending={isPending}
          errorMessage={errorMessage}
          successInvitation={successInvitation ?? null}
          onCancel={() => onOpenChange(false)}
          onSubmit={onSubmit}
        />
      </KaduDialogContent>
    </KaduDialog>
  );
}

interface BodyProps {
  isPending: boolean;
  errorMessage?: string;
  successInvitation: Invitation | null;
  onCancel: () => void;
  onSubmit: (payload: InvitePayload) => void;
}

function Body({
  isPending,
  errorMessage,
  successInvitation,
  onCancel,
  onSubmit,
}: BodyProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamRole>("MANAGER");

  if (successInvitation) {
    return <SuccessStep invitation={successInvitation} onClose={onCancel} />;
  }

  const trimmed = email.trim();
  const isEmailValid = trimmed.length > 0 && trimmed.includes("@");
  const canSubmit = isEmailValid && !isPending;

  return (
    <>
      <KaduDialogHeader>
        <KaduDialogTitle>Invite a team member</KaduDialogTitle>
        <KaduDialogDescription>
          They'll get an invite link to set their password and join your shop.
        </KaduDialogDescription>
      </KaduDialogHeader>

      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          onSubmit({ email: trimmed, role });
        }}
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="invite-email"
            className="font-inter text-[13px] font-medium text-kadu-text"
          >
            Email
          </label>
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@yourshop.lr"
            autoComplete="off"
            required
            disabled={isPending}
            className={cn(
              "h-11 rounded-[8px] border border-[#eeeff2] bg-white px-3",
              "font-geist text-[14px] text-kadu-text outline-none",
              "focus:border-kadu-navy disabled:cursor-not-allowed disabled:opacity-60",
            )}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="invite-role"
            className="font-inter text-[13px] font-medium text-kadu-text"
          >
            Role
          </label>
          <select
            id="invite-role"
            value={role}
            onChange={(e) => setRole(e.target.value as TeamRole)}
            disabled={isPending}
            className={cn(
              "h-11 rounded-[8px] border border-[#eeeff2] bg-white px-3",
              "font-geist text-[14px] text-kadu-text outline-none",
              "focus:border-kadu-navy disabled:cursor-not-allowed disabled:opacity-60",
            )}
          >
            {INVITABLE_ROLES.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {errorMessage && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-2 font-geist text-[12px] text-[#a31818]"
          >
            {errorMessage}
          </p>
        )}

        <KaduDialogFooter>
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending && <Loader2 aria-hidden className="size-4 animate-spin" />}
            {isPending ? "Sending…" : "Send invite"}
          </button>
        </KaduDialogFooter>
      </form>
    </>
  );
}

interface SuccessStepProps {
  invitation: Invitation;
  onClose: () => void;
}

function SuccessStep({ invitation, onClose }: SuccessStepProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Best-effort: the partner-app deploys behind one origin. If
  // `window.location.origin` isn't present (very old jsdom), the
  // relative URL is still usable in the partner's clipboard.
  const fullUrl =
    typeof window !== "undefined" && window.location?.origin
      ? `${window.location.origin}${invitation.url}`
      : invitation.url;

  // Clear the "Copied!" timer if the dialog unmounts mid-flash so we
  // don't call setState on an unmounted component.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    try {
      // Some test environments don't expose navigator.clipboard.
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard?.writeText
      ) {
        await navigator.clipboard.writeText(fullUrl);
      }
      setCopied(true);
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      // Swallow — the URL is still visible on screen so the partner
      // can copy by hand. No need to surface an error.
    }
  };

  return (
    <>
      <KaduDialogHeader>
        <KaduDialogTitle>Invitation sent</KaduDialogTitle>
        <KaduDialogDescription>
          Share this link with your teammate. It expires in 7 days.
        </KaduDialogDescription>
      </KaduDialogHeader>

      <div className="mt-4 flex flex-col gap-3">
        <div className="flex items-stretch gap-2">
          <input
            readOnly
            value={fullUrl}
            aria-label="Invitation URL"
            className="flex-1 truncate rounded-[8px] border border-[#eeeff2] bg-[#f6f7f9] px-3 py-2 font-geist text-[13px] text-kadu-text outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-[8px] border px-3 py-2 font-geist text-[13px] font-medium transition-colors",
              copied
                ? "border-[#cfe9d3] bg-[#f1faf2] text-[#1f7a3a]"
                : "border-[#eeeff2] bg-white text-kadu-text hover:bg-[#f6f7f9]",
            )}
          >
            {copied ? (
              <Check aria-hidden className="size-4" />
            ) : (
              <Copy aria-hidden className="size-4" />
            )}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
      </div>

      <KaduDialogFooter>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          Done
        </button>
      </KaduDialogFooter>
    </>
  );
}
