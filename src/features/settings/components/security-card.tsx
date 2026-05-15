/**
 * SecurityCard — Figma 1562:6601 middle section.
 *
 * Plain row: "Password" label + an orange "Change Password" CTA that
 * opens a `KaduDialog` with the current/new/confirm form. Submission
 * hits POST /auth/partner/password-change (existing endpoint from
 * PR-9A).
 */

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Lock, MessageCircle } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import {
  KaduDialog,
  KaduDialogContent,
  KaduDialogDescription,
  KaduDialogFooter,
  KaduDialogHeader,
  KaduDialogTitle,
} from "@/components/ui/kadu-dialog";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { EyeToggle } from "@/components/ui/eye-toggle";
import {
  PasswordStrengthMeter,
  evaluatePassword,
} from "@/components/ui/password-strength-meter";
import type { AppError } from "@/types/api";

interface PasswordChangeBody {
  currentPassword: string;
  newPassword: string;
}

export function SecurityCard() {
  const [open, setOpen] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  return (
    <section className="flex flex-col gap-4 rounded-[12px] bg-white p-6">
      <header className="flex items-center gap-2">
        <MessageCircle aria-hidden className="size-5 text-kadu-text" />
        <h2 className="flex-1 font-inter text-[16px] font-semibold text-kadu-text">
          Security
        </h2>
      </header>
      <div className="flex items-center gap-3 py-1">
        <div className="flex w-[140px] shrink-0 items-center gap-1.5 text-kadu-description">
          <Lock aria-hidden className="size-4" />
          <span className="font-geist text-[13px]">Password</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="font-geist text-[14px] font-medium text-[#e97007] underline-offset-2 hover:underline"
        >
          Change Password
        </button>
      </div>

      {savedAt !== null && (
        <p
          key={savedAt}
          role="status"
          aria-live="polite"
          className="rounded-[8px] border border-[#cfe9d3] bg-[#f1faf2] p-3 font-geist text-[13px] text-[#1f7a3a]"
        >
          Password updated.
        </p>
      )}

      <ChangePasswordDialog
        open={open}
        onOpenChange={setOpen}
        onSuccess={() => setSavedAt(Date.now())}
      />
    </section>
  );
}

// ─── Dialog ───────────────────────────────────────────────────────────────────

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function ChangePasswordDialog({
  open,
  onOpenChange,
  onSuccess,
}: ChangePasswordDialogProps) {
  return (
    <KaduDialog open={open} onOpenChange={onOpenChange}>
      <KaduDialogContent size="md">
        <Body
          // Re-key on open so successive opens always start fresh.
          key={open ? "open" : "closed"}
          onCancel={() => onOpenChange(false)}
          onSuccess={() => {
            onSuccess();
            onOpenChange(false);
          }}
        />
      </KaduDialogContent>
    </KaduDialog>
  );
}

interface BodyProps {
  onCancel: () => void;
  onSuccess: () => void;
}

function Body({ onCancel, onSuccess }: BodyProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const mutation = useMutation({
    mutationFn: async (body: PasswordChangeBody) => {
      const res = await apiClient.post<{ ok: true }>(
        "/auth/partner/password-change",
        body,
      );
      return res.data;
    },
    onSuccess: () => {
      onSuccess();
    },
    onError: (err: AppError) => {
      console.error("[settings/password] save failed:", err.message);
    },
  });

  const evaluation = evaluatePassword(next);
  const passwordsMatch = next.length > 0 && next === confirm;
  const showMismatch = confirm.length > 0 && next !== confirm;
  const showSame =
    current.length > 0 && next.length > 0 && current === next;
  const canSubmit =
    current.length > 0 &&
    evaluation.isValid &&
    passwordsMatch &&
    !showSame &&
    !mutation.isPending;
  const errMsg = (mutation.error as unknown as AppError | undefined)?.message;

  return (
    <>
      <KaduDialogHeader>
        <KaduDialogTitle>Change password</KaduDialogTitle>
        <KaduDialogDescription>
          Enter your current password and pick a stronger one. You'll stay signed in on this device.
        </KaduDialogDescription>
      </KaduDialogHeader>

      <form
        className="mt-4 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          mutation.mutate({ currentPassword: current, newPassword: next });
        }}
        noValidate
      >
        <Field label="Current password" htmlFor="dlg-current-password">
          <KaduPillInput
            id="dlg-current-password"
            type={showCurrent ? "text" : "password"}
            autoComplete="current-password"
            value={current}
            onValueChange={setCurrent}
            hasError={!!errMsg}
            required
            suffix={
              <EyeToggle
                visible={showCurrent}
                onToggle={() => setShowCurrent((v) => !v)}
              />
            }
          />
        </Field>
        <Field label="New password" htmlFor="dlg-new-password">
          <KaduPillInput
            id="dlg-new-password"
            type={showNext ? "text" : "password"}
            autoComplete="new-password"
            value={next}
            onValueChange={setNext}
            aria-describedby="dlg-strength"
            hasError={showSame}
            required
            suffix={
              <EyeToggle
                visible={showNext}
                onToggle={() => setShowNext((v) => !v)}
              />
            }
          />
        </Field>
        <Field label="Confirm new password" htmlFor="dlg-confirm-password">
          <KaduPillInput
            id="dlg-confirm-password"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onValueChange={setConfirm}
            hasError={showMismatch}
            required
            suffix={
              <EyeToggle
                visible={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />
            }
          />
        </Field>

        <PasswordStrengthMeter id="dlg-strength" password={next} />

        {showMismatch && (
          <p role="alert" className="font-geist text-[13px] text-kadu-danger">
            Passwords don't match.
          </p>
        )}
        {showSame && (
          <p role="alert" className="font-geist text-[13px] text-kadu-danger">
            New password must differ from the current one.
          </p>
        )}
        {errMsg && (
          <p
            role="alert"
            className="rounded-[8px] border border-[#fde3e3] bg-[#fff5f5] p-3 font-geist text-[13px] text-[#a31818]"
          >
            {errMsg}
          </p>
        )}

        <KaduDialogFooter>
          <button
            type="button"
            onClick={onCancel}
            disabled={mutation.isPending}
            className="rounded-full border border-[#eeeff2] bg-white px-5 py-2 font-geist text-[14px] font-medium text-kadu-text transition-colors hover:bg-[#f6f7f9] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-kadu-navy px-5 py-2 font-geist text-[14px] font-medium text-white transition-colors hover:bg-kadu-navy-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {mutation.isPending && (
              <Loader2 aria-hidden className="size-4 animate-spin" />
            )}
            {mutation.isPending ? "Saving…" : "Update password"}
          </button>
        </KaduDialogFooter>
      </form>
    </>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={htmlFor}
        className="font-inter text-[13px] font-medium text-kadu-text"
      >
        {label}
      </label>
      {children}
    </div>
  );
}
