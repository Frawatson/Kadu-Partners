/**
 * Settings — Team — Figma 1591:9410 + 1592:10189.
 *
 * Header (title + Invite CTA) → list of team-member cards. Each card
 * exposes an inline role select (disabled for OWNER rows) and a
 * delete trash. Delete opens a destructive `KaduConfirmDialog`;
 * Invite opens the two-step dialog and on success swaps to a card
 * that exposes the invitation URL for manual sharing (until email
 * delivery is wired — flagged in phase-9-settings.md Risks #9).
 *
 * The MSW handler enforces a LAST_OWNER guard server-side; the page
 * surfaces those errors as inline page-level alerts. The card also
 * client-disables OWNER actions for clarity.
 */

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Loader2, UserPlus } from "lucide-react";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import { KaduConfirmDialog } from "@/components/ui/kadu-dialog";
import type { AppError } from "@/types/api";
import type {
  Invitation,
  InviteResponse,
  TeamMember,
  TeamRole,
} from "@/types/settings";
import { TeamMemberCard } from "./components/team-member-card";
import {
  InviteTeamMemberDialog,
  type InvitePayload,
} from "./components/invite-team-member-dialog";

async function fetchTeam(): Promise<TeamMember[]> {
  const res = await apiClient.get<TeamMember[]>("/settings/team");
  return res.data;
}

export function SettingsTeamPage() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ["settings", "team"], queryFn: fetchTeam });

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteResult, setInviteResult] = useState<Invitation | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [confirming, setConfirming] = useState<TeamMember | null>(null);
  const [pageError, setPageError] = useState<string | null>(null);

  const invalidate = () => {
    queryClient
      .invalidateQueries({ queryKey: ["settings", "team"] })
      .catch(() => {
        /* invalidation is best-effort */
      });
  };

  const inviteMutation = useMutation({
    mutationFn: async (payload: InvitePayload) => {
      const res = await apiClient.post<InviteResponse>(
        "/settings/team/invitations",
        payload,
      );
      return res.data;
    },
    onSuccess: (data) => {
      setInviteResult(data.invitation);
      setInviteError(null);
      invalidate();
    },
    onError: (err: AppError) => {
      setInviteError(err.message || "Couldn't send the invite. Try again.");
    },
  });

  const roleMutation = useMutation({
    mutationFn: async (vars: { id: string; role: TeamRole }) => {
      const res = await apiClient.patch<TeamMember>(
        `/settings/team/${vars.id}`,
        { role: vars.role },
      );
      return res.data;
    },
    onSuccess: () => {
      invalidate();
      setPageError(null);
    },
    onError: (err: AppError) => {
      setPageError(err.message || "Couldn't change role.");
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiClient.delete(`/settings/team/${id}`);
    },
    onSuccess: () => {
      invalidate();
      setConfirming(null);
      setPageError(null);
    },
    onError: (err: AppError) => {
      setPageError(err.message || "Couldn't remove this member.");
      setConfirming(null);
    },
  });

  const team = query.data ?? [];
  const pendingRoleId = roleMutation.isPending
    ? roleMutation.variables?.id ?? null
    : null;

  const openInvite = () => {
    setInviteError(null);
    setInviteResult(null);
    setInviteOpen(true);
  };
  const closeInvite = () => {
    if (inviteMutation.isPending) return;
    setInviteOpen(false);
    setInviteError(null);
    setInviteResult(null);
    inviteMutation.reset();
  };

  const confirmingIsPending = confirming?.status === "PENDING";

  // Avoid a nested ternary in the JSX below — pre-compute the dialog
  // copy based on what we're confirming.
  let confirmDescription = "This action cannot be undone.";
  if (confirming) {
    confirmDescription = confirmingIsPending
      ? `${confirming.email} will lose access to the invite link.`
      : `${confirming.name || confirming.email} will lose access to the shop.`;
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] bg-white p-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-inter text-[16px] font-medium tracking-[-0.48px] text-kadu-text">
            Team management
          </h2>
          <p className="font-geist text-[14px] text-kadu-description">
            Invite teammates, assign roles, and remove access.
          </p>
        </div>
        <button
          type="button"
          onClick={openInvite}
          className="inline-flex items-center gap-2 rounded-[8px] bg-kadu-navy px-4 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark"
        >
          <UserPlus aria-hidden className="size-4" />
          Invite team member
        </button>
      </header>

      {pageError && (
        <div
          role="alert"
          className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
        >
          {pageError}
        </div>
      )}

      <Body
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error}
        team={team}
        pendingRoleId={pendingRoleId}
        pendingRemoveId={
          removeMutation.isPending
            ? removeMutation.variables ?? null
            : null
        }
        onRoleChange={(id, role) => {
          setPageError(null);
          roleMutation.mutate({ id, role });
        }}
        onDelete={(member) => {
          setPageError(null);
          setConfirming(member);
        }}
      />

      <InviteTeamMemberDialog
        open={inviteOpen}
        onOpenChange={(next) => {
          if (!next) closeInvite();
          else setInviteOpen(true);
        }}
        isPending={inviteMutation.isPending}
        errorMessage={inviteError ?? undefined}
        successInvitation={inviteResult}
        onSubmit={(payload) => inviteMutation.mutate(payload)}
      />

      <KaduConfirmDialog
        open={confirming !== null}
        onOpenChange={(next) => {
          if (removeMutation.isPending) return;
          if (!next) setConfirming(null);
        }}
        title={
          confirmingIsPending
            ? "Revoke invitation?"
            : "Remove team member?"
        }
        description={confirmDescription}
        confirmLabel={confirmingIsPending ? "Yes, revoke" : "Yes, remove"}
        cancelLabel="Cancel"
        variant="destructive"
        isPending={removeMutation.isPending}
        onConfirm={() => {
          if (confirming) removeMutation.mutate(confirming.id);
        }}
      />
    </div>
  );
}

interface BodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  team: readonly TeamMember[];
  pendingRoleId: string | null;
  pendingRemoveId: string | null;
  onRoleChange: (id: string, role: TeamRole) => void;
  onDelete: (member: TeamMember) => void;
}

function Body({
  isLoading,
  isError,
  error,
  team,
  pendingRoleId,
  pendingRemoveId,
  onRoleChange,
  onDelete,
}: BodyProps) {
  if (isLoading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[200px] items-center justify-center rounded-[8px] bg-white text-kadu-description"
      >
        <Loader2 aria-hidden className="size-5 animate-spin" />
        <span className="ml-2 font-geist text-[14px]">Loading team…</span>
      </div>
    );
  }
  if (isError) {
    const message =
      (error as unknown as AppError | undefined)?.message ??
      "We couldn't load your team. Try again in a moment.";
    return (
      <div className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-4 font-geist text-[14px] text-[#a31818]">
        {message}
      </div>
    );
  }
  return (
    <ul aria-label="Team members" className="flex flex-col gap-2">
      {team.map((member) => (
        <li key={member.id}>
          <TeamMemberCard
            member={member}
            isPending={
              pendingRoleId === member.id || pendingRemoveId === member.id
            }
            onRoleChange={(role) => onRoleChange(member.id, role)}
            onDelete={() => onDelete(member)}
          />
        </li>
      ))}
    </ul>
  );
}
