/**
 * Create Account — set password — Figma 1080:503 (empty) + 1531:10067 (filled).
 *
 * Reads the invite token from the URL, submits {token, password} to
 * /auth/partner/invite/accept, sets the session, and forwards the partner
 * to /onboarding/profile (added in PR-2B; for now the catch-all redirects
 * an authenticated, non-onboarded partner to /dashboard until the gate
 * lands).
 *
 * Validation is intentionally simpler than the Reset Password screen:
 * non-empty + match + minimum 8 characters. The Reset Password screen's
 * 5-rule strength meter is NOT shown here per the design.
 */

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { KaduPillInput } from "@/components/ui/kadu-pill-input";
import { KaduPillButton } from "@/components/ui/kadu-pill-button";
import { EyeToggle } from "@/components/ui/eye-toggle";
import { useAuthStore } from "@/stores/auth.store";
import { useLocationStore } from "@/stores/location.store";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth-constants";
import type { AppError } from "@/types/api";
import type { PartnerProfile } from "@/types/partner";

interface AcceptInviteResponse {
  accessToken: string;
  refreshToken: string;
  partner: PartnerProfile;
}

export function CreateAccountPage() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const setLocations = useLocationStore((s) => s.setLocations);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: async (payload: { token: string; password: string }) => {
      const res = await apiClient.post<AcceptInviteResponse>(
        "/auth/partner/invite/accept",
        payload,
      );
      return res.data;
    },
    onSuccess: (data) => {
      setSession(
        { accessToken: data.accessToken, refreshToken: data.refreshToken },
        data.partner,
      );
      setLocations(data.partner.locations, data.partner.activeLocationId);
      // PR-2B adds /onboarding/profile + the RequireAuth gate. Until then,
      // an authenticated non-onboarded partner falls through the catch-all
      // to /dashboard — acceptable mid-flight state per phase plan.
      navigate("/onboarding/profile", { replace: true });
    },
    onError: (err: AppError) => {
      setError(
        err.message ?? "We couldn't create your account. Please try again.",
      );
    },
  });

  // Token-error state — render before any form work.
  if (!token) {
    return (
      <div className="flex w-full max-w-[499px] flex-col items-center gap-[24px]">
        <img
          src="/kadu-icon.svg"
          alt="Kadû"
          className="h-[53px] w-[53px] rounded-2xl object-contain"
        />
        <div className="flex flex-col items-center gap-[20px] text-center">
          <h1 className="font-geist text-[26px] font-bold leading-tight text-kadu-navy">
            Invalid invite link
          </h1>
          <p className="font-geist text-[14px] leading-5 text-kadu-gray">
            This invite link is missing or has expired. Ask your shop owner for
            a new one.
          </p>
        </div>
        <Link
          to="/login"
          className="block text-center font-satoshi text-[14px] font-medium text-kadu-navy hover:opacity-70 transition-opacity"
        >
          Back to log in
        </Link>
      </div>
    );
  }

  const passwordsMatch =
    password.length > 0 && password === confirmPassword;
  const passwordLongEnough = password.length >= MIN_PASSWORD_LENGTH;
  const showMismatchError =
    confirmPassword.length > 0 && password !== confirmPassword;
  const canSubmit =
    passwordLongEnough && passwordsMatch && !mutation.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!canSubmit || !token) return;
    mutation.mutate({ token, password });
  }

  return (
    <div className="flex w-full max-w-[499px] flex-col items-center gap-[40px]">
      {/* Top logo (stub for the horizontal lockup) */}
      <img
        src="/kadu-icon.svg"
        alt="Kadû"
        className="h-[53px] w-[53px] rounded-2xl object-contain"
      />

      {/* Heading */}
      <div className="flex flex-col items-center gap-[20px] text-center w-[407px] max-w-full">
        <h1 className="font-geist text-[30px] font-bold leading-[36px] text-kadu-navy">
          Welcome to Kadu Partner
        </h1>
        <p className="font-geist text-[16px] leading-[20px] text-kadu-gray">
          Set a password to start creating your partner account
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="flex w-full flex-col gap-[30px]"
        noValidate
      >
        <div className="flex flex-col gap-[16px]">
          <KaduPillInput
            id="create-password"
            label="Password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Enter password"
            value={password}
            onValueChange={setPassword}
            hasError={!!error}
            required
            suffix={
              <EyeToggle
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />
            }
          />
          <KaduPillInput
            id="create-confirm-password"
            label="Confirm password"
            name="confirmPassword"
            type={showConfirm ? "text" : "password"}
            autoComplete="new-password"
            placeholder="Confirm Password"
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

        {showMismatchError && (
          <p
            role="alert"
            className="-mt-[14px] flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            Passwords don't match.
          </p>
        )}

        {!showMismatchError && password.length > 0 && !passwordLongEnough && (
          <p
            role="alert"
            className="-mt-[14px] flex items-center gap-1.5 font-satoshi text-[13px] text-kadu-danger"
          >
            <span className="inline-block size-1.5 rounded-full bg-kadu-danger shrink-0" />
            Password must be at least {MIN_PASSWORD_LENGTH} characters.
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

      {/* Footer */}
      <p className="text-center font-geist text-[14px] leading-[20px] text-kadu-gray">
        By continuing, you're agreeing to our Customer Terms of Service,
        Privacy Policy, and Cookie Policy
      </p>
    </div>
  );
}
