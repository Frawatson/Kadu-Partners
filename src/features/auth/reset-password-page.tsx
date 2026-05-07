/**
 * Reset Password page — Figma 1080:609.
 *
 * Reads the reset token from `?token=…`. Submits {token, currentPassword,
 * newPassword} to /auth/partner/reset-password. On success, returns the
 * user to /login with a one-time success banner.
 *
 * NOTE: the design shows three fields including "Current password", which
 * is unusual for a forgot-flow reset. Implemented as designed; the field
 * may be dropped after designer review (see phase-1-auth.md "Frame 2.1
 * ambiguity").
 */

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { KaduLogo } from "@/components/ui/kadu-logo";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import {
  PasswordStrengthMeter,
  evaluatePassword,
} from "@/components/ui/password-strength-meter";
import type { AppError } from "@/types/api";

interface ResetPayload {
  token: string;
  currentPassword: string;
  newPassword: string;
}

interface EyeToggleProps {
  visible: boolean;
  onToggle: () => void;
}

function EyeToggle({ visible, onToggle }: EyeToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="text-kadu-gray hover:text-kadu-navy transition-colors"
      aria-label={visible ? "Hide password" : "Show password"}
    >
      {visible ? (
        <EyeOff className="h-[20px] w-[20px]" />
      ) : (
        <Eye className="h-[20px] w-[20px]" />
      )}
    </button>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async (payload: ResetPayload) => {
      const res = await apiClient.post<{ ok: true }>(
        "/auth/partner/reset-password",
        payload,
      );
      return res.data;
    },
    onSuccess: () => {
      navigate("/login", { replace: true, state: { resetSuccess: true } });
    },
    onError: (err: AppError) => {
      setError(
        err.message ?? "We couldn't reset your password. Please try again.",
      );
    },
  });

  // Token error state — render before any form work.
  if (!token) {
    return (
      <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
        <KaduLogo
          title="Invalid reset link"
          subtitle="This password reset link is missing or has expired. Request a new one to continue."
        />
        <Link
          to="/forgot-password"
          className="block text-center font-satoshi text-[14px] font-medium text-kadu-navy hover:opacity-70 transition-opacity"
        >
          Request a new link
        </Link>
      </div>
    );
  }

  const evaluation = evaluatePassword(newPassword);
  const showMismatchError =
    confirmPassword.length > 0 && newPassword !== confirmPassword;
  const passwordsMatch =
    newPassword.length > 0 && newPassword === confirmPassword;
  const canSubmit =
    currentPassword.length > 0 &&
    evaluation.isValid &&
    passwordsMatch &&
    !mutation.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!canSubmit) return;
    mutation.mutate({ token, currentPassword, newPassword });
  }

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
      <KaduLogo
        title="Forgot Password?"
        subtitle="Enter your email to receive a password reset link"
      />
      <form
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-[30px]"
        noValidate
      >
        <div className="flex flex-col gap-[16px]">
          <KaduPillInput
            id="current-password"
            label="Current password"
            name="currentPassword"
            type={showCurrent ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Current password"
            value={currentPassword}
            onValueChange={setCurrentPassword}
            hasError={!!error}
            required
            suffix={
              <EyeToggle
                visible={showCurrent}
                onToggle={() => setShowCurrent((v) => !v)}
              />
            }
          />
          <KaduPillInput
            id="new-password"
            label="New password"
            name="newPassword"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            placeholder="New password"
            value={newPassword}
            onValueChange={setNewPassword}
            hasError={!!error}
            aria-describedby="password-strength"
            required
            suffix={
              <EyeToggle
                visible={showNew}
                onToggle={() => setShowNew((v) => !v)}
              />
            }
          />
          <KaduPillInput
            id="confirm-password"
            label="Confirm password"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Confirm password"
            value={confirmPassword}
            onValueChange={setConfirmPassword}
            hasError={!!error || showMismatchError}
            required
            suffix={
              <EyeToggle
                visible={showConfirm}
                onToggle={() => setShowConfirm((v) => !v)}
              />
            }
          />
        </div>

        <PasswordStrengthMeter
          id="password-strength"
          password={newPassword}
        />

        {showMismatchError && (
          <p
            role="alert"
            className="flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            Passwords don't match.
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            {error}
          </p>
        )}

        <KaduPillButton disabled={!canSubmit} isLoading={mutation.isPending}>
          Continue
        </KaduPillButton>
      </form>
    </div>
  );
}
